import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useJogadores } from "@/hooks/useDatabase";
import { useInscricoes } from "@/hooks/useEquipasCampeonato";
import { useJogadoresInscritos, useInscreverJogadores, useRemoverJogadorInscrito } from "@/hooks/useInscricoesPessoas";
import { JogadorDialog, EditJogadorButton } from "@/components/JogadorForm";
import { formatNumero } from "@/utils/formatNumero";
import { User, X, Users } from "lucide-react";
import CsvImportDialog from "@/components/CsvImportDialog";

const JogadoresInscritosManager = ({ campeonatoId }: { campeonatoId: string }) => {
  const { toast } = useToast();
  const [equipaId, setEquipaId] = useState<string>("");
  const [seleccao, setSeleccao] = useState<string[]>([]);
  const { data: inscricoesEquipas = [] } = useInscricoes(campeonatoId);
  const { data: jogadores = [] } = useJogadores();
  const { data: inscritos = [] } = useJogadoresInscritos(campeonatoId);
  const inscrever = useInscreverJogadores();
  const remover = useRemoverJogadorInscrito();

  const equipas = useMemo(() => inscricoesEquipas.map((i: any) => i.equipa).filter(Boolean), [inscricoesEquipas]);
  const equipaAtual = equipaId || equipas[0]?.id || "";
  const inscritosIds = useMemo(() => new Set(inscritos.map((i: any) => i.jogador_id)), [inscritos]);
  const inscritosEquipa = inscritos.filter((i: any) => i.equipa_id === equipaAtual);
  const disponiveis = (jogadores as any[]).filter((j) => j.equipa_id === equipaAtual && !inscritosIds.has(j.id));

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast({ title: ok }); }
    catch (e: any) { toast({ title: "Erro", description: e.message, variant: "destructive" }); }
  };

  if (!equipas.length) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Inscreva primeiro as equipas no separador "Equipas".</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={equipaAtual} onValueChange={(v) => { setEquipaId(v); setSeleccao([]); }}>
          <SelectTrigger className="w-full sm:w-[260px]"><SelectValue placeholder="Equipa" /></SelectTrigger>
          <SelectContent>
            {equipas.map((e: any) => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}
          </SelectContent>
        </Select>
        <JogadorDialog equipas={equipas as any} defaultEquipaId={equipaAtual} />
        <CsvImportDialog tipo="jogadores" campeonatoId={campeonatoId} equipas={equipas as any[]} />
        <Badge variant="secondary" className="ml-auto gap-1"><Users className="h-3 w-3" /> {inscritos.length} inscritos</Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="stat-card p-3 sm:p-4">
          <h3 className="mb-3 font-heading text-base font-bold text-foreground">Inscritos nesta edição ({inscritosEquipa.length})</h3>
          <ul className="divide-y divide-border">
            {inscritosEquipa.map((i: any) => (
              <li key={i.id} className="flex items-center gap-2 py-2">
                <span className="w-8 text-center text-xs tabular-nums text-muted-foreground">{formatNumero(i.jogador?.numero)}</span>
                {i.jogador?.foto_url ? (
                  <img src={i.jogador.foto_url} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
                ) : (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted"><User className="h-4 w-4 text-muted-foreground" /></div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{i.jogador?.nome}</p>
                  <p className="text-xs text-muted-foreground">{i.jogador?.posicao}</p>
                </div>
                {i.jogador && <EditJogadorButton jogador={i.jogador} equipas={equipas as any} />}
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" title="Retirar da edição"
                  onClick={() => run(() => remover.mutateAsync(i.id), "Jogador retirado da edição")}>
                  <X className="h-4 w-4" />
                </Button>
              </li>
            ))}
            {!inscritosEquipa.length && <li className="py-6 text-center text-sm text-muted-foreground">Nenhum jogador inscrito.</li>}
          </ul>
        </div>

        <div className="stat-card p-3 sm:p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-heading text-base font-bold text-foreground">Plantel disponível ({disponiveis.length})</h3>
            {disponiveis.length > 0 && (
              <Button variant="outline" size="sm" onClick={() => setSeleccao(disponiveis.map((j) => j.id))}>Selecionar todos</Button>
            )}
          </div>
          <ul className="max-h-[360px] divide-y divide-border overflow-y-auto">
            {disponiveis.map((j: any) => (
              <li key={j.id} className="flex items-center gap-2 py-2">
                <Checkbox checked={seleccao.includes(j.id)} onCheckedChange={() => setSeleccao((s) => s.includes(j.id) ? s.filter((x) => x !== j.id) : [...s, j.id])} />
                <span className="w-8 text-center text-xs tabular-nums text-muted-foreground">{formatNumero(j.numero)}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">{j.nome}</span>
                <span className="text-xs text-muted-foreground">{j.posicao}</span>
              </li>
            ))}
            {!disponiveis.length && <li className="py-6 text-center text-sm text-muted-foreground">Todo o plantel já está inscrito.</li>}
          </ul>
          <Button className="mt-3 w-full" disabled={!seleccao.length || inscrever.isPending}
            onClick={() => run(async () => {
              await inscrever.mutateAsync({ campeonato_id: campeonatoId, jogadores: seleccao.map((id) => ({ id, equipa_id: equipaAtual })) });
              setSeleccao([]);
            }, "Jogadores inscritos")}>
            Inscrever na edição ({seleccao.length})
          </Button>
        </div>
      </div>
    </div>
  );
};

export default JogadoresInscritosManager;
