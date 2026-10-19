import { useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useEquipasGlobais, useInscricoes } from "@/hooks/useEquipasCampeonato";
import { useJogadores } from "@/hooks/useDatabase";
import {
  validarEquipas, validarJogadores, descarregarCsv,
  MODELO_EQUIPAS_CSV, MODELO_JOGADORES_CSV,
  type LinhaValidada, type EquipaCsv, type JogadorCsv,
} from "@/utils/csvImport";
import { formatNumero } from "@/utils/formatNumero";
import { AlertTriangle, CheckCircle2, Download, FileUp, Info, XCircle } from "lucide-react";

const MAX_LINHAS = 500;
const MAX_BYTES = 1024 * 1024;

type Props =
  | { tipo: "equipas"; campeonatoId?: string; numEquipas?: number | null }
  | { tipo: "jogadores"; campeonatoId?: string; equipas: { id: string; nome: string }[]; equipaFixaId?: string };

const CsvImportDialog = (props: Props) => {
  const { tipo, campeonatoId } = props;
  const { toast } = useToast();
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [ficheiro, setFicheiro] = useState<string | null>(null);
  const [texto, setTexto] = useState("");
  const [erroFicheiro, setErroFicheiro] = useState<string | null>(null);
  const [soErros, setSoErros] = useState(false);
  const [aGravar, setAGravar] = useState(false);

  const { data: equipasGlobais = [] } = useEquipasGlobais();
  const { data: jogadores = [] } = useJogadores();
  const { data: inscricoes = [] } = useInscricoes(campeonatoId);

  const equipaFixaId = tipo === "jogadores" ? props.equipaFixaId : undefined;
  const equipasAlvo = tipo === "jogadores" ? props.equipas : [];

  const resultado = useMemo(() => {
    if (!texto) return null;
    if (tipo === "equipas") return validarEquipas(texto, equipasGlobais as any[]);
    return validarJogadores(texto, equipasAlvo, jogadores as any[], equipaFixaId);
  }, [texto, tipo, equipasGlobais, jogadores, equipasAlvo, equipaFixaId]);

  const linhas = (resultado?.linhas ?? []) as LinhaValidada<EquipaCsv | JogadorCsv>[];
  const validas = linhas.filter((l) => l.estado === "valida");
  const existentes = linhas.filter((l) => l.estado === "existente");
  const comErro = linhas.filter((l) => l.estado === "erro");

  // Limite de equipas da edição (só no painel do campeonato)
  const inscritasIds = new Set((inscricoes as any[]).map((i) => i.equipa_id));
  const numEquipas = tipo === "equipas" ? props.numEquipas : null;
  const aInscrever = tipo === "equipas" && campeonatoId
    ? validas.length + existentes.filter((l) => !inscritasIds.has(l.existenteId!)).length
    : 0;
  const excedeLimite = !!(numEquipas && campeonatoId && inscritasIds.size + aInscrever > numEquipas);
  const demasiadas = linhas.length > MAX_LINHAS;

  const totalGravar = tipo === "equipas" && campeonatoId ? aInscrever : validas.length;
  const podeGravar = totalGravar > 0 && !excedeLimite && !demasiadas && !resultado?.erroGeral;

  const reset = () => {
    setFicheiro(null); setTexto(""); setErroFicheiro(null); setSoErros(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const lerFicheiro = async (f: File | undefined) => {
    if (!f) return;
    setErroFicheiro(null);
    if (!/\.csv$/i.test(f.name) && f.type !== "text/csv") { setErroFicheiro("Escolha um ficheiro .csv"); return; }
    if (f.size > MAX_BYTES) { setErroFicheiro("Ficheiro demasiado grande (máx. 1 MB)"); return; }
    let t = await f.text();
    // Ficheiros guardados pelo Excel em Windows-1252 aparecem com "�"
    if (t.includes("\uFFFD")) {
      const buf = await f.arrayBuffer();
      t = new TextDecoder("windows-1252").decode(buf);
    }
    setFicheiro(f.name);
    setTexto(t);
  };

  const gravar = async () => {
    setAGravar(true);
    try {
      if (tipo === "equipas") {
        let novosIds: string[] = [];
        if (validas.length) {
          const rows = validas.map((l) => ({ ...(l.dados as EquipaCsv), campeonato_id: campeonatoId ?? null }));
          const { data, error } = await supabase.from("equipas").insert(rows).select("id");
          if (error) throw error;
          novosIds = (data ?? []).map((d) => d.id);
        }
        if (campeonatoId) {
          const ids = [...novosIds, ...existentes.map((l) => l.existenteId!).filter((id) => !inscritasIds.has(id))];
          if (ids.length) {
            const { error } = await supabase
              .from("campeonato_equipas")
              .upsert(ids.map((equipa_id) => ({ campeonato_id: campeonatoId, equipa_id })), { onConflict: "campeonato_id,equipa_id" });
            if (error) throw error;
          }
          toast({ title: "Importação concluída", description: `${novosIds.length} equipa(s) criada(s) e ${ids.length} inscrita(s) na edição.` });
        } else {
          toast({ title: "Importação concluída", description: `${novosIds.length} equipa(s) criada(s).` });
        }
        qc.invalidateQueries({ queryKey: ["equipas"] });
        qc.invalidateQueries({ queryKey: ["campeonato_equipas"] });
        qc.invalidateQueries({ queryKey: ["classificacao"] });
      } else {
        const rows = validas.map((l) => {
          const d = l.dados as JogadorCsv;
          return { nome: d.nome, numero: d.numero!, posicao: d.posicao, equipa_id: d.equipa_id!, is_capitao: d.is_capitao };
        });
        const { data, error } = await supabase.from("jogadores").insert(rows).select("id, equipa_id");
        if (error) throw error;
        if (campeonatoId && data?.length) {
          const { error: e2 } = await (supabase as any)
            .from("campeonato_jogadores")
            .upsert(data.map((j) => ({ campeonato_id: campeonatoId, jogador_id: j.id, equipa_id: j.equipa_id })), { onConflict: "campeonato_id,jogador_id" });
          if (e2) throw e2;
        }
        toast({
          title: "Importação concluída",
          description: `${data?.length ?? 0} jogador(es) criado(s)${campeonatoId ? " e inscrito(s) na edição" : ""}.`,
        });
        qc.invalidateQueries({ queryKey: ["jogadores"] });
        qc.invalidateQueries({ queryKey: ["campeonato_jogadores"] });
      }
      reset();
      setOpen(false);
    } catch (e: any) {
      const dup = e?.code === "23505";
      toast({
        title: "Não foi possível importar",
        description: dup ? "Há registos repetidos (nome ou número já existente). Nada foi gravado." : e?.message,
        variant: "destructive",
      });
    } finally {
      setAGravar(false);
    }
  };

  const visiveis = soErros ? comErro : linhas;
  const titulo = tipo === "equipas" ? "Importar equipas (CSV)" : "Importar jogadores (CSV)";
  const colunasAjuda = tipo === "equipas"
    ? "Obrigatórias: nome, bairro. Opcionais: municipio, provincia, ano_fundacao, presidente, treinador, campo, contacto, descricao, cor_primaria, cor_secundaria, facebook_url, instagram_url."
    : `Obrigatórias: ${equipaFixaId ? "" : "equipa, "}nome, numero (0–999). Opcionais: posicao (Guarda-redes, Defesa, Médio, Avançado), capitao (sim/não).`;

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-2">
          <FileUp className="h-4 w-4" /> {tipo === "equipas" ? "Importar equipas" : "Importar jogadores"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading">{titulo}</DialogTitle>
          <DialogDescription>
            Escolha o ficheiro, confira a pré-visualização e só depois grave. Linhas com erros não são gravadas.
          </DialogDescription>
        </DialogHeader>

        {!ficheiro ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                {colunasAjuda} A primeira linha deve ser o cabeçalho. Aceita separador vírgula ou ponto e vírgula.
                {tipo === "jogadores" && !equipaFixaId && " O nome da equipa tem de corresponder a uma equipa existente"}
                {tipo === "jogadores" && !equipaFixaId && (campeonatoId ? " inscrita nesta edição." : " no sistema.")}
              </span>
            </div>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border p-6 text-center hover:bg-muted/40">
              <FileUp className="h-8 w-8 text-primary" />
              <span className="text-sm font-semibold text-foreground">Escolher ficheiro CSV</span>
              <span className="text-xs text-muted-foreground">Até {MAX_LINHAS} linhas · máx. 1 MB</span>
              <input ref={inputRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => lerFicheiro(e.target.files?.[0])} />
            </label>
            {erroFicheiro && <p className="text-sm text-destructive">{erroFicheiro}</p>}
            <Button
              variant="ghost" size="sm" className="gap-2"
              onClick={() => tipo === "equipas"
                ? descarregarCsv("modelo-equipas.csv", MODELO_EQUIPAS_CSV)
                : descarregarCsv("modelo-jogadores.csv", MODELO_JOGADORES_CSV)}
            >
              <Download className="h-4 w-4" /> Descarregar modelo
            </Button>
          </div>
        ) : (
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="max-w-full truncate text-sm font-medium text-foreground">{ficheiro}</span>
              <Badge variant="secondary">{linhas.length} linha(s)</Badge>
              <Badge className="gap-1 bg-primary/15 text-primary hover:bg-primary/15"><CheckCircle2 className="h-3 w-3" /> {validas.length} válida(s)</Badge>
              {existentes.length > 0 && <Badge variant="outline" className="gap-1"><Info className="h-3 w-3" /> {existentes.length} já existente(s)</Badge>}
              {comErro.length > 0 && <Badge variant="destructive" className="gap-1"><XCircle className="h-3 w-3" /> {comErro.length} com erro</Badge>}
            </div>

            {resultado?.erroGeral && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{resultado.erroGeral}</p>}
            {demasiadas && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">O ficheiro tem mais de {MAX_LINHAS} linhas. Divida-o em ficheiros menores.</p>}
            {excedeLimite && (
              <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                Esta edição aceita {numEquipas} equipas e já tem {inscritasIds.size}. Retire {inscritasIds.size + aInscrever - numEquipas!} linha(s) do ficheiro ou aumente o número de equipas.
              </p>
            )}

            {comErro.length > 0 && (
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input type="checkbox" checked={soErros} onChange={(e) => setSoErros(e.target.checked)} /> Mostrar só linhas com erro
              </label>
            )}

            <ul className="max-h-[45vh] divide-y divide-border overflow-y-auto rounded-lg border border-border">
              {visiveis.map((l) => {
                const Icon = l.estado === "erro" ? XCircle : l.estado === "existente" ? Info : CheckCircle2;
                const cor = l.estado === "erro" ? "text-destructive" : l.estado === "existente" ? "text-muted-foreground" : "text-primary";
                return (
                  <li key={l.linha} className={`flex gap-2 p-2 ${l.estado === "erro" ? "bg-destructive/5" : ""}`}>
                    <span className="w-8 shrink-0 pt-0.5 text-right text-[11px] tabular-nums text-muted-foreground">L{l.linha}</span>
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${cor}`} />
                    <div className="min-w-0 flex-1">
                      {tipo === "equipas" ? (
                        <p className="truncate text-sm font-medium text-foreground">
                          {(l.dados as EquipaCsv).nome || "—"} <span className="font-normal text-muted-foreground">· {(l.dados as EquipaCsv).bairro || "—"}</span>
                        </p>
                      ) : (
                        <p className="truncate text-sm font-medium text-foreground">
                          <span className="mr-1 tabular-nums text-muted-foreground">{formatNumero((l.dados as JogadorCsv).numero)}</span>
                          {(l.dados as JogadorCsv).nome || "—"}
                          <span className="font-normal text-muted-foreground"> · {(l.dados as JogadorCsv).posicao || "—"} · {(l.dados as JogadorCsv).equipa_nome || "—"}</span>
                        </p>
                      )}
                      {l.erros.map((e) => <p key={e} className="text-xs text-destructive">{e}</p>)}
                      {l.avisos.map((a) => (
                        <p key={a} className="flex items-center gap-1 text-xs text-muted-foreground"><AlertTriangle className="h-3 w-3" /> {a}</p>
                      ))}
                    </div>
                  </li>
                );
              })}
              {!visiveis.length && <li className="p-4 text-center text-sm text-muted-foreground">Sem linhas para mostrar.</li>}
            </ul>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={reset} disabled={aGravar}>Escolher outro ficheiro</Button>
              <Button onClick={gravar} disabled={!podeGravar || aGravar}>
                {aGravar ? "A gravar..." : tipo === "equipas" && campeonatoId
                  ? `Gravar e inscrever ${totalGravar} equipa(s)`
                  : `Gravar ${totalGravar} ${tipo === "equipas" ? "equipa(s)" : "jogador(es)"}`}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default CsvImportDialog;
