import { formatNumero } from "@/utils/formatNumero";
import { useEffect, useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Trash2, Plus, Loader2, AlertCircle, Goal, Square } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useArbitros, useJogadores } from "@/hooks/useDatabase";
import { useGolosByJogo, useCartoesByJogo, useRegistarResultado, useSuspensoes, type GoloInput, type CartaoInput } from "@/hooks/useResultados";
import { useUpdateJogo } from "@/hooks/useDatabase";
import { isEliminatoria } from "@/lib/fases";

interface Props {
  jogo: any | null;
  onClose: () => void;
}

const RegistarResultadoDialog = ({ jogo, onClose }: Props) => {
  const open = !!jogo;
  const { toast } = useToast();
  const { data: arbitros = [] } = useArbitros(jogo?.campeonato_id);
  const { data: jogadoresAll = [] } = useJogadores();
  const { data: golosExist = [] } = useGolosByJogo(jogo?.id);
  const { data: cartoesExist = [] } = useCartoesByJogo(jogo?.id);
  const { data: suspensoes = [] } = useSuspensoes(jogo?.campeonato_id);
  const registar = useRegistarResultado();
  const updateJogo = useUpdateJogo();

  const [arbitroId, setArbitroId] = useState<string>("");
  const [rCasa, setRCasa] = useState<string>("0");
  const [rFora, setRFora] = useState<string>("0");
  const [pCasa, setPCasa] = useState<string>("0");
  const [pFora, setPFora] = useState<string>("0");
  const isKO = isEliminatoria(jogo?.fase_jogo);
  const [golos, setGolos] = useState<(GoloInput & { _k: string })[]>([]);
  const [cartoes, setCartoes] = useState<(CartaoInput & { _k: string })[]>([]);

  const jogadoresCasa = useMemo(
    () => jogadoresAll.filter((j: any) => j.equipa_id === jogo?.equipa_casa_id),
    [jogadoresAll, jogo?.equipa_casa_id]
  );
  const jogadoresFora = useMemo(
    () => jogadoresAll.filter((j: any) => j.equipa_id === jogo?.equipa_fora_id),
    [jogadoresAll, jogo?.equipa_fora_id]
  );

  const suspensosAtivos = useMemo(
    () => new Set(suspensoes.filter((s: any) => s.ativa && s.jogos_cumpridos < s.jogos_suspensao).map((s: any) => s.jogador_id)),
    [suspensoes]
  );

  // Hydrate when opened
  useEffect(() => {
    if (!jogo) return;
    setArbitroId(jogo.arbitro_id || "");
    setRCasa(jogo.resultado_casa?.toString() ?? "0");
    setRFora(jogo.resultado_fora?.toString() ?? "0");
    setPCasa(jogo.penaltis_casa?.toString() ?? "0");
    setPFora(jogo.penaltis_fora?.toString() ?? "0");
    setGolos(
      (golosExist || []).map((g: any) => ({
        _k: g.id,
        jogador_id: g.jogador_id,
        equipa_id: g.equipa_id,
        minuto: g.minuto,
        tipo: g.tipo,
      }))
    );
    setCartoes(
      (cartoesExist || []).map((c: any) => ({
        _k: c.id,
        jogador_id: c.jogador_id,
        equipa_id: c.equipa_id,
        minuto: c.minuto,
        tipo: c.tipo,
      }))
    );
  }, [jogo?.id, golosExist.length, cartoesExist.length]);

  const addGolo = (equipa_id: string) =>
    setGolos((g) => [...g, { _k: crypto.randomUUID(), jogador_id: null, equipa_id, minuto: null, tipo: "normal" }]);
  const addCartao = (equipa_id: string) =>
    setCartoes((c) => [...c, { _k: crypto.randomUUID(), jogador_id: "", equipa_id, minuto: null, tipo: "amarelo" }]);

  // Compute live totals (must run unconditionally — hooks order)
  const computed = useMemo(() => {
    let casa = 0, fora = 0;
    if (!jogo) return { casa, fora };
    for (const g of golos) {
      if (g.tipo === "autogolo") {
        if (g.equipa_id === jogo.equipa_casa_id) fora += 1;
        else if (g.equipa_id === jogo.equipa_fora_id) casa += 1;
      } else {
        if (g.equipa_id === jogo.equipa_casa_id) casa += 1;
        else if (g.equipa_id === jogo.equipa_fora_id) fora += 1;
      }
    }
    return { casa, fora };
  }, [golos, jogo?.equipa_casa_id, jogo?.equipa_fora_id]);

  if (!jogo) return null;

  const totalCasa = parseInt(rCasa) || 0;
  const totalFora = parseInt(rFora) || 0;
  const matchOk = computed.casa === totalCasa && computed.fora === totalFora;

  const handleSave = async () => {
    if (!arbitroId) {
      toast({ title: "Selecione o árbitro", variant: "destructive" });
      return;
    }
    if (!matchOk) {
      toast({
        title: "Marcadores não correspondem ao resultado",
        description: `Marcadores: ${computed.casa}-${computed.fora} / Resultado: ${totalCasa}-${totalFora}`,
        variant: "destructive",
      });
      return;
    }
    // Validar autogolo precisa de equipa, mas pode não ter jogador
    for (const g of golos) {
      if (g.tipo !== "autogolo" && !g.jogador_id) {
        toast({ title: "Cada golo precisa de um marcador (exceto autogolos)", variant: "destructive" });
        return;
      }
    }
    for (const c of cartoes) {
      if (!c.jogador_id) {
        toast({ title: "Cada cartão precisa de um jogador", variant: "destructive" });
        return;
      }
    }
    const empate = totalCasa === totalFora;
    const penC = parseInt(pCasa) || 0;
    const penF = parseInt(pFora) || 0;
    if (isKO && empate && penC === penF) {
      toast({
        title: "Defina as grandes penalidades",
        description: "Um jogo eliminatório não pode terminar empatado — indique o vencedor nos pénaltis.",
        variant: "destructive",
      });
      return;
    }
    try {
      await registar.mutateAsync({
        jogo_id: jogo.id,
        arbitro_id: arbitroId,
        resultado_casa: totalCasa,
        resultado_fora: totalFora,
        golos: golos.map(({ _k, ...rest }) => rest),
        cartoes: cartoes.map(({ _k, ...rest }) => rest),
      });
      if (isKO) {
        await updateJogo.mutateAsync({
          id: jogo.id,
          penaltis_casa: empate ? penC : null,
          penaltis_fora: empate ? penF : null,
        } as any);
      }
      toast({
        title: isKO ? "Resultado guardado — vencedor apurado!" : "Resultado registado!",
        description: isKO ? "A árvore da eliminatória é atualizada automaticamente." : undefined,
      });
      onClose();
    } catch (err: any) {
      toast({ title: "Erro ao registar", description: err.message, variant: "destructive" });
    }
  };

  const renderGoloRow = (g: GoloInput & { _k: string }, idx: number) => {
    const lista = g.equipa_id === jogo.equipa_casa_id ? jogadoresCasa : jogadoresFora;
    return (
      <div key={g._k} className="grid grid-cols-[minmax(0,1fr)_4rem_2.25rem] items-center gap-2 rounded-lg border border-border bg-muted/20 p-2 sm:grid-cols-12 sm:border-0 sm:bg-transparent sm:p-0">
        <Select
          value={g.tipo}
          onValueChange={(v) => setGolos((arr) => arr.map((x, i) => (i === idx ? { ...x, tipo: v as any } : x)))}
        >
          <SelectTrigger className="col-span-3 h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="normal">Golo</SelectItem>
            <SelectItem value="penalti">Penálti</SelectItem>
            <SelectItem value="autogolo">Autogolo</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={g.jogador_id ?? "none"}
          onValueChange={(v) => setGolos((arr) => arr.map((x, i) => (i === idx ? { ...x, jogador_id: v === "none" ? null : v } : x)))}
        >
          <SelectTrigger className="col-span-1 h-9 min-w-0 sm:col-span-6"><SelectValue placeholder="Jogador" /></SelectTrigger>
          <SelectContent>
            {g.tipo === "autogolo" && <SelectItem value="none">— sem marcador —</SelectItem>}
            {lista.map((j: any) => (
              <SelectItem key={j.id} value={j.id}>
                #{formatNumero(j.numero)} {j.nome}{suspensosAtivos.has(j.id) ? " ⚠" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="number"
          placeholder="min"
          className="col-span-1 h-9 px-2 text-center sm:col-span-2"
          value={g.minuto ?? ""}
          onChange={(e) =>
            setGolos((arr) => arr.map((x, i) => (i === idx ? { ...x, minuto: e.target.value ? parseInt(e.target.value) : null } : x)))
          }
        />
        <Button variant="ghost" size="icon" className="col-span-1 h-9 w-9 text-destructive" aria-label="Remover marcador" onClick={() => setGolos((arr) => arr.filter((_, i) => i !== idx))}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    );
  };

  const renderCartaoRow = (c: CartaoInput & { _k: string }, idx: number) => {
    const lista = c.equipa_id === jogo.equipa_casa_id ? jogadoresCasa : jogadoresFora;
    return (
      <div key={c._k} className="grid grid-cols-[minmax(0,1fr)_4rem_2.25rem] items-center gap-2 rounded-lg border border-border bg-muted/20 p-2 sm:grid-cols-12 sm:border-0 sm:bg-transparent sm:p-0">
        <Select
          value={c.tipo}
          onValueChange={(v) => setCartoes((arr) => arr.map((x, i) => (i === idx ? { ...x, tipo: v as any } : x)))}
        >
          <SelectTrigger className="col-span-3 h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="amarelo">Amarelo</SelectItem>
            <SelectItem value="vermelho">Vermelho</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={c.jogador_id || ""}
          onValueChange={(v) => setCartoes((arr) => arr.map((x, i) => (i === idx ? { ...x, jogador_id: v } : x)))}
        >
          <SelectTrigger className="col-span-1 h-9 min-w-0 sm:col-span-6"><SelectValue placeholder="Jogador" /></SelectTrigger>
          <SelectContent>
            {lista.map((j: any) => (
              <SelectItem key={j.id} value={j.id}>#{formatNumero(j.numero)} {j.nome}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="number"
          placeholder="min"
          className="col-span-1 h-9 px-2 text-center sm:col-span-2"
          value={c.minuto ?? ""}
          onChange={(e) =>
            setCartoes((arr) => arr.map((x, i) => (i === idx ? { ...x, minuto: e.target.value ? parseInt(e.target.value) : null } : x)))
          }
        />
        <Button variant="ghost" size="icon" className="col-span-1 h-9 w-9 text-destructive" aria-label="Remover cartão" onClick={() => setCartoes((arr) => arr.filter((_, i) => i !== idx))}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registar Resultado</DialogTitle>
        </DialogHeader>
        <div className="space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 p-3 sm:p-4">
            <div className="min-w-0 flex-1 text-right">
              <p className="text-xs font-semibold text-foreground sm:text-sm">{jogo.equipa_casa?.nome}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1 sm:mx-4 sm:gap-2">
              <Input type="number" min={0} value={rCasa} onChange={(e) => setRCasa(e.target.value)} className="w-12 px-1 text-center text-lg font-bold sm:w-16 sm:text-xl" />
              <span className="text-lg font-bold sm:text-xl">-</span>
              <Input type="number" min={0} value={rFora} onChange={(e) => setRFora(e.target.value)} className="w-12 px-1 text-center text-lg font-bold sm:w-16 sm:text-xl" />
            </div>
            <div className="min-w-0 flex-1 text-left">
              <p className="text-xs font-semibold text-foreground sm:text-sm">{jogo.equipa_fora?.nome}</p>
            </div>
          </div>

          {isKO && totalCasa === totalFora && (
            <div className="rounded-xl border border-border bg-muted/20 p-4">
              <Label className="text-sm">Grandes penalidades (desempate obrigatório)</Label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Input type="number" min={0} value={pCasa} onChange={(e) => setPCasa(e.target.value)} className="w-16 text-center font-bold" />
                <span className="font-bold">-</span>
                <Input type="number" min={0} value={pFora} onChange={(e) => setPFora(e.target.value)} className="w-16 text-center font-bold" />
                <span className="w-full text-xs text-muted-foreground sm:w-auto">Necessário para apurar o vencedor da eliminatória.</span>
              </div>
            </div>
          )}

          <div className={`flex items-start gap-2 rounded-lg px-3 py-2 text-xs sm:items-center sm:text-sm ${matchOk ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`}>
            <AlertCircle className="h-4 w-4" />
            Marcadores: <strong>{computed.casa}-{computed.fora}</strong> / Resultado: <strong>{totalCasa}-{totalFora}</strong>
            {matchOk ? " ✓" : " — devem coincidir"}
          </div>

          {/* Árbitro */}
          <div>
            <Label>Árbitro <span className="text-destructive">*</span></Label>
            <Select value={arbitroId} onValueChange={setArbitroId}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Selecionar árbitro" /></SelectTrigger>
              <SelectContent>
                {arbitros.map((a: any) => <SelectItem key={a.id} value={a.id}>{a.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Golos */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <Label className="flex items-center gap-2"><Goal className="h-4 w-4" /> Marcadores</Label>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => addGolo(jogo.equipa_casa_id)} className="h-8 gap-1">
                  <Plus className="h-3 w-3" /> Casa
                </Button>
                <Button size="sm" variant="outline" onClick={() => addGolo(jogo.equipa_fora_id)} className="h-8 gap-1">
                  <Plus className="h-3 w-3" /> Fora
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              {golos.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">Sem marcadores. Adicione golos para casa ou fora.</p>
              ) : (
                golos.map(renderGoloRow)
              )}
            </div>
          </div>

          {/* Cartões */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <Label className="flex items-center gap-2"><Square className="h-4 w-4" /> Cartões</Label>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => addCartao(jogo.equipa_casa_id)} className="h-8 gap-1">
                  <Plus className="h-3 w-3" /> Casa
                </Button>
                <Button size="sm" variant="outline" onClick={() => addCartao(jogo.equipa_fora_id)} className="h-8 gap-1">
                  <Plus className="h-3 w-3" /> Fora
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              {cartoes.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">Sem cartões.</p>
              ) : (
                cartoes.map(renderCartaoRow)
              )}
            </div>
          </div>

          <Button onClick={handleSave} disabled={registar.isPending || !matchOk || !arbitroId} className="w-full gap-2">
            {registar.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {isKO ? "Guardar e Avançar Vencedor" : "Guardar Resultado"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RegistarResultadoDialog;
