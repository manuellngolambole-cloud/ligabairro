import { useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useCampeonato, useEquipas, useJogos, useUpdateJogo, useDeleteJogo, useBulkCreateJogos } from "@/hooks/useDatabase";
import { gerarCalendarioCampeonato } from "@/utils/calendarEngine";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import RegistarResultadoDialog from "@/components/RegistarResultadoDialog";
import { formatDate } from "@/lib/formatDate";
import { Calendar, Gavel, Goal, Loader2, Pencil, Search, Trash2 } from "lucide-react";

const JogosManager = ({ campeonatoId }: { campeonatoId: string }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: championship } = useCampeonato(campeonatoId);
  const { data: equipas = [] } = useEquipas(campeonatoId);
  const { data: jogos = [] } = useJogos(campeonatoId);
  const updateJogo = useUpdateJogo();
  const deleteJogo = useDeleteJogo();
  const bulkCreateJogos = useBulkCreateJogos();

  const [busca, setBusca] = useState("");
  const [showCal, setShowCal] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [calStart, setCalStart] = useState(new Date().toISOString().split("T")[0]);
  const [calJornadas, setCalJornadas] = useState("");
  const [editing, setEditing] = useState<any>(null);
  const [editData, setEditData] = useState({ data: "", jornada: 1 });
  const [resultadoJogo, setResultadoJogo] = useState<any>(null);

  const lista = useMemo(() => {
    const q = busca.toLowerCase();
    return (jogos as any[]).filter((m) => !q || m.equipa_casa?.nome?.toLowerCase().includes(q) || m.equipa_fora?.nome?.toLowerCase().includes(q));
  }, [jogos, busca]);

  const err = (e: any) => toast({ title: "Erro", description: e.message, variant: "destructive" });

  const gerar = async () => {
    if (jogos.length > 0 && !confirm(`Já existem ${jogos.length} jogos. Gerar novos jogos adicionais?`)) return;
    setGenerating(true);
    try {
      const { matches, error } = gerarCalendarioCampeonato({
        campeonato: (championship ?? {}) as any,
        equipas: equipas as any,
        startDate: calStart,
        targetJornadas: calJornadas ? parseInt(calJornadas) : undefined,
      });
      if (error) { toast({ title: "Não foi possível gerar", description: error, variant: "destructive" }); return; }
      await bulkCreateJogos.mutateAsync(matches.map((m) => ({
        campeonato_id: campeonatoId, equipa_casa_id: m.equipa_casa_id, equipa_fora_id: m.equipa_fora_id,
        jornada: m.jornada, data: m.data, fase_jogo: m.fase_jogo ?? null, bracket_slot: m.bracket_slot ?? null,
        status: "pendente" as const, created_by: user?.id,
      })));
      toast({ title: `${matches.length} jogos gerados!` });
      setShowCal(false);
    } catch (e: any) { err(e); } finally { setGenerating(false); }
  };

  const guardar = async () => {
    try {
      await updateJogo.mutateAsync({ id: editing.id, data: editData.data, jornada: editData.jornada });
      toast({ title: "Jogo atualizado!" }); setEditing(null);
    } catch (e: any) { err(e); }
  };

  const eliminar = async (id: string) => {
    if (!confirm("Eliminar este jogo?")) return;
    try { await deleteJogo.mutateAsync(id); toast({ title: "Jogo eliminado!" }); } catch (e: any) { err(e); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full flex-1 sm:max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar por equipa..." className="pl-8" />
        </div>
        <Button onClick={() => setShowCal(true)} className="gap-2"><Calendar className="h-4 w-4" /> Gerar Calendário</Button>
      </div>

      <div className="space-y-2">
        {lista.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhum jogo.</p>}
        {lista.map((m: any) => (
          <div key={m.id} className="stat-card p-3">
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-right text-xs font-semibold text-foreground sm:text-sm">{m.equipa_casa?.nome}</span>
              <span className="w-[76px] shrink-0 text-center">
                {m.status === "finalizado"
                  ? <span className="font-heading text-lg font-bold text-foreground">{m.resultado_casa} - {m.resultado_fora}</span>
                  : <span className="text-xs text-muted-foreground">{formatDate(m.data)}</span>}
              </span>
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground sm:text-sm">{m.equipa_fora?.nome}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
              <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                <Gavel className="h-3 w-3" /> <span className="truncate">{m.arbitro?.nome ?? "Sem árbitro"}</span> · J{m.jornada}
              </span>
              <div className="flex items-center gap-1">
                <Button size="sm" className="h-7 gap-1 text-xs" onClick={() => setResultadoJogo(m)}><Goal className="h-3.5 w-3.5" /> Resultado</Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" title="Editar data/jornada"
                  onClick={() => { setEditing(m); setEditData({ data: m.data || "", jornada: m.jornada || 1 }); }}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => eliminar(m.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={showCal} onOpenChange={setShowCal}>
        <DialogContent>
          <DialogHeader><DialogTitle>Gerar Calendário Automático</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><label className="text-sm text-muted-foreground">Data de início</label>
              <Input type="date" value={calStart} onChange={(e) => setCalStart(e.target.value)} className="mt-1" /></div>
            <div><label className="text-sm text-muted-foreground">Nº de Jornadas</label>
              <Input type="number" min={1} placeholder="Auto" value={calJornadas} onChange={(e) => setCalJornadas(e.target.value)} className="mt-1" /></div>
          </div>
          <Button onClick={gerar} disabled={generating || equipas.length < 2} className="w-full gap-2">
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4" />} Gerar Calendário
          </Button>
          {equipas.length < 2 && <p className="text-xs text-destructive">Precisa de pelo menos 2 equipas.</p>}
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Editar Jogo</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-3">
              <p className="text-sm font-medium text-foreground">{editing.equipa_casa?.nome} vs {editing.equipa_fora?.nome}</p>
              <div><label className="text-sm text-muted-foreground">Data</label>
                <Input type="date" value={editData.data} onChange={(e) => setEditData((p) => ({ ...p, data: e.target.value }))} className="mt-1" /></div>
              <div><label className="text-sm text-muted-foreground">Jornada</label>
                <Input type="number" min={1} value={editData.jornada} onChange={(e) => setEditData((p) => ({ ...p, jornada: parseInt(e.target.value) || 1 }))} className="mt-1" /></div>
              <Button onClick={guardar} disabled={updateJogo.isPending} className="w-full">Guardar Alterações</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <RegistarResultadoDialog jogo={resultadoJogo} onClose={() => setResultadoJogo(null)} />
    </div>
  );
};

export default JogosManager;
