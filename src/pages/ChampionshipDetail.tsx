import { useState, useMemo, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonato, useEquipas, useJogos, useJogadores, useClassificacao, useArbitros, useUpdateJogo, useDeleteJogo, useBulkCreateJogos } from "@/hooks/useDatabase";
import { useAuth } from "@/contexts/AuthContext";
import { EquipaDialog, EditEquipaButton, DeleteEquipaButton } from "@/components/EquipaForm";
import { JogadorDialog, EditJogadorButton, DeleteJogadorButton } from "@/components/JogadorForm";
import { Trophy, ArrowLeft, Shield, User, Gavel, Calendar, Loader2, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import SearchInput from "@/components/SearchInput";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { gerarCalendarioCampeonato } from "@/utils/calendarEngine";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import RegistarResultadoDialog from "@/components/RegistarResultadoDialog";
import JogoDetalhesDialog from "@/components/JogoDetalhesDialog";
import { Eye, Goal } from "lucide-react";
import { formatDate } from "@/lib/formatDate";
import { jogosLiga, jogosEliminatoria, faseLabelJogo } from "@/lib/fases";
import LicencaStatusCard from "@/components/LicencaStatusCard";
import EquipasParticipantesManager from "@/components/EquipasParticipantesManager";
import CampeaoDestaque from "@/components/CampeaoDestaque";
import { determinarCampeao } from "@/lib/campeao";
import { useGrupos } from "@/hooks/useGrupos";


const POSICOES = ["Guarda-redes", "Defesa", "Médio", "Avançado"];

const ChampionshipDetail = () => {
  const { id } = useParams();
  const { data: championship, isLoading: loadingChamp } = useCampeonato(id);
  const { setCampeonatoAtivo } = useCampeonatoAtivo();
  useEffect(() => { if (championship) setCampeonatoAtivo(championship); }, [championship?.id]);
  const { data: equipas = [] } = useEquipas(id);
  const { data: jogos = [] } = useJogos(id);
  const { data: jogadores = [] } = useJogadores();
  const { data: classificacao = [] } = useClassificacao(id);
  const { data: grupos = [] } = useGrupos(id);
  const tabelasClassificativas = useMemo(() => {
    if (championship?.tipo_competicao !== "grupos_eliminatorias") {
      return [{ key: "geral", titulo: "", rows: classificacao as any[] }];
    }
    const grupoDaEquipa: Record<string, string | null> = {};
    equipas.forEach((e: any) => { grupoDaEquipa[e.id] = e.grupo_id ?? null; });
    const byGroup: Record<string, any[]> = {};
    (classificacao as any[]).forEach((t: any) => {
      const g = (t.grupo_id ?? grupoDaEquipa[t.equipa_id]) ?? "__sem_grupo__";
      (byGroup[g] ||= []).push(t);
    });
    const tabelas = grupos
      .map((g: any) => ({ key: g.id, titulo: `Grupo ${g.nome}`, rows: byGroup[g.id] || [] }))
      .filter((t) => t.rows.length > 0);
    if (byGroup["__sem_grupo__"]?.length) {
      tabelas.push({ key: "__sem_grupo__", titulo: "Sem grupo", rows: byGroup["__sem_grupo__"] });
    }
    return tabelas;
  }, [championship?.tipo_competicao, classificacao, equipas, grupos]);
  const campeao = useMemo(
    () => (id ? determinarCampeao(id, jogos as any[], classificacao as any[], equipas as any[]) : null),
    [id, jogos, classificacao, equipas]
  );
  const { user, role } = useAuth();
  const { data: arbitros = [] } = useArbitros();
  const updateJogo = useUpdateJogo();
  const deleteJogo = useDeleteJogo();
  const bulkCreateJogos = useBulkCreateJogos();
  const { toast } = useToast();
  const canManage = role === "superadmin" || role === "admin_campeonato";

  // Generate calendar state
  const [generatingCal, setGeneratingCal] = useState(false);
  const [calStartDate, setCalStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [calJornadas, setCalJornadas] = useState<string>("");
  const [showCalDialog, setShowCalDialog] = useState(false);

  // Edit game state (data/jornada apenas)
  const [editingGame, setEditingGame] = useState<any>(null);
  const [editData, setEditData] = useState({ data: "", jornada: 1 });
  // Registar resultado / Detalhes
  const [resultadoJogo, setResultadoJogo] = useState<any>(null);
  const [detalhesJogo, setDetalhesJogo] = useState<any>(null);

  const handleGenerateCalendar = async () => {
    if (jogos.length > 0) {
      const confirmed = confirm(`Já existem ${jogos.length} jogos neste campeonato. Deseja gerar novos jogos adicionais?`);
      if (!confirmed) return;
    }
    setGeneratingCal(true);
    try {
      const target = calJornadas ? parseInt(calJornadas) : undefined;
      const { matches, error, tipo } = gerarCalendarioCampeonato({
        campeonato: (championship ?? {}) as any,
        equipas: equipas as any,
        startDate: calStartDate,
        targetJornadas: target,
      });
      if (error) {
        toast({ title: "Não foi possível gerar", description: error, variant: "destructive" });
        return;
      }

      const inserts = matches.map(m => ({
        campeonato_id: id!,
        equipa_casa_id: m.equipa_casa_id,
        equipa_fora_id: m.equipa_fora_id,
        jornada: m.jornada,
        data: m.data,
        fase_jogo: m.fase_jogo ?? null,
        bracket_slot: m.bracket_slot ?? null,
        status: "pendente" as const,
        created_by: user?.id,
      }));
      await bulkCreateJogos.mutateAsync(inserts);
      toast({
        title: `${matches.length} jogos gerados automaticamente!`,
        description:
          tipo === "grupos_eliminatorias"
            ? "Fase de grupos criada. A eliminatória é gerada automaticamente no fim dos grupos."
            : undefined,
      });
      setShowCalDialog(false);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setGeneratingCal(false);
    }
  };

  const handleEditGame = (game: any) => {
    setEditingGame(game);
    setEditData({ data: game.data || "", jornada: game.jornada || 1 });
  };

  const handleSaveGame = async () => {
    if (!editingGame) return;
    try {
      await updateJogo.mutateAsync({
        id: editingGame.id,
        data: editData.data,
        jornada: editData.jornada,
      });
      toast({ title: "Jogo atualizado!" });
      setEditingGame(null);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const handleDeleteGame = async (gameId: string) => {
    if (!confirm("Eliminar este jogo?")) return;
    try {
      await deleteJogo.mutateAsync(gameId);
      toast({ title: "Jogo eliminado!" });
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  // Filters
  const [searchJogador, setSearchJogador] = useState("");
  const [searchEquipa, setSearchEquipa] = useState("");
  const [searchJogo, setSearchJogo] = useState("");
  const [filterPosicao, setFilterPosicao] = useState("all");
  const [filterEquipa, setFilterEquipa] = useState("all");
  const [filterCapitao, setFilterCapitao] = useState(false);

  const campEquipaIds = equipas.map(e => e.id);
  const campJogadores = useMemo(() => {
    return jogadores
      .filter((j: any) => campEquipaIds.includes(j.equipa_id))
      .filter((j: any) => !searchJogador || j.nome.toLowerCase().includes(searchJogador.toLowerCase()))
      .filter((j: any) => filterPosicao === "all" || j.posicao === filterPosicao)
      .filter((j: any) => filterEquipa === "all" || j.equipa_id === filterEquipa)
      .filter((j: any) => !filterCapitao || j.is_capitao);
  }, [jogadores, campEquipaIds, searchJogador, filterPosicao, filterEquipa, filterCapitao]);

  const filteredEquipas = useMemo(() => {
    if (!searchEquipa) return equipas;
    return equipas.filter(e => e.nome.toLowerCase().includes(searchEquipa.toLowerCase()) || e.bairro.toLowerCase().includes(searchEquipa.toLowerCase()));
  }, [equipas, searchEquipa]);

  const [jogoScope, setJogoScope] = useState<"liga" | "eliminatorias">("liga");
  useEffect(() => {
    if ((championship as any)?.tipo_competicao === "eliminatoria_direta") setJogoScope("eliminatorias");
  }, [(championship as any)?.tipo_competicao]);

  const filteredJogos = useMemo(() => {
    const base = jogoScope === "liga" ? jogosLiga(jogos as any[]) : jogosEliminatoria(jogos as any[]);
    if (!searchJogo) return base;
    const q = searchJogo.toLowerCase();
    return base.filter((m: any) =>
      m.equipa_casa?.nome?.toLowerCase().includes(q) || m.equipa_fora?.nome?.toLowerCase().includes(q)
    );
  }, [jogos, searchJogo, jogoScope]);

  const nLiga = useMemo(() => jogosLiga(jogos as any[]).length, [jogos]);
  const nKO = useMemo(() => jogosEliminatoria(jogos as any[]).length, [jogos]);

  if (loadingChamp) {
    return <div className="min-h-screen"><Navbar /><div className="container py-20 text-center text-muted-foreground">A carregar...</div></div>;
  }

  if (!championship) {
    return (
      <div className="min-h-screen"><Navbar />
        <div className="container py-20 text-center">
          <h1 className="font-heading text-3xl text-foreground">Campeonato não encontrado</h1>
          <Link to="/campeonatos"><Button variant="outline" className="mt-4">Voltar</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="py-8" style={{ background: `linear-gradient(135deg, ${championship.cor_primaria}ee, ${championship.cor_primaria}88)` }}>
        <div className="container">
          <Link to="/campeonatos" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary-foreground/70 hover:text-primary-foreground">
            <ArrowLeft className="h-4 w-4" /> Campeonatos
          </Link>
          <div className="flex items-center gap-4">
            {championship.logotipo_url ? (
              <img src={championship.logotipo_url} alt={championship.nome} className="h-16 w-16 rounded-2xl object-cover" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-foreground/20 backdrop-blur-sm">
                <Trophy className="h-8 w-8 text-primary-foreground" />
              </div>
            )}
            <div>
              <h1 className="font-heading text-3xl font-bold text-primary-foreground md:text-4xl">{championship.nome}</h1>
              <p className="text-primary-foreground/70">{championship.bairro} • {championship.epoca}</p>
              {championship.patrocinadores && (
                <p className="mt-1 text-xs text-primary-foreground/50">Patrocinadores: {championship.patrocinadores}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container py-8">
        {campeao && (
          <div className="mb-6">
            <CampeaoDestaque campeao={campeao} campeonatoNome={championship.nome} epoca={championship.epoca} />
          </div>
        )}
        <div className="mb-6">
          <LicencaStatusCard campeonatoId={championship.id} />
        </div>
        <Tabs defaultValue="classificacao">

          <TabsList className="mb-6 w-full justify-start">
            <TabsTrigger value="classificacao">Classificação</TabsTrigger>
            <TabsTrigger value="jogos">Jogos ({jogos.length})</TabsTrigger>
            <TabsTrigger value="equipas">Equipas ({equipas.length})</TabsTrigger>
            {canManage && <TabsTrigger value="participantes">Participantes</TabsTrigger>}
            <TabsTrigger value="jogadores">Jogadores ({campJogadores.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="classificacao">
            {championship.tipo_competicao === "eliminatoria_direta" ? (
              <div className="rounded-xl border border-border p-8 text-center">
                <p className="font-heading text-lg font-bold text-foreground">Competição por eliminatórias</p>
                <p className="mt-2 text-muted-foreground">Este formato não utiliza tabela classificativa.</p>
              </div>
            ) : classificacao.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Nenhuma equipa registada ainda.</p>
            ) : (
              <div className="space-y-8">
                {tabelasClassificativas.map(({ key, titulo, rows }) => (
                  <div key={key} className="overflow-x-auto rounded-xl border border-border">
                    {titulo && (
                      <div className="border-b border-border bg-muted/40 px-4 py-2 font-heading text-sm font-bold uppercase tracking-wider text-foreground">
                        {titulo}
                      </div>
                    )}
                    <table className="w-full min-w-[640px] text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="px-4 py-3 text-left font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">#</th>
                          <th className="px-4 py-3 text-left font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">Equipa</th>
                          <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">J</th>
                          <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">V</th>
                          <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">E</th>
                          <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">D</th>
                          <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">GM</th>
                          <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">GS</th>
                          <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">SG</th>
                          <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-foreground">PTS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((t: any, i: number) => (
                          <tr key={t.equipa_id} className={`border-b border-border transition-colors hover:bg-muted/30 ${i < 1 ? "bg-primary/5" : ""}`}>
                            <td className="px-4 py-3">
                              <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? "bg-sport-gold text-sport-dark" : i < 3 ? "bg-primary/10 text-primary" : "text-muted-foreground"}`}>{i + 1}</span>
                            </td>
                            <td className="px-4 py-3 font-semibold text-foreground">{t.nome}</td>
                            <td className="px-4 py-3 text-center text-muted-foreground">{t.jogos}</td>
                            <td className="px-4 py-3 text-center text-muted-foreground">{t.vitorias}</td>
                            <td className="px-4 py-3 text-center text-muted-foreground">{t.empates}</td>
                            <td className="px-4 py-3 text-center text-muted-foreground">{t.derrotas}</td>
                            <td className="px-4 py-3 text-center text-muted-foreground">{t.golos_marcados}</td>
                            <td className="px-4 py-3 text-center text-muted-foreground">{t.golos_sofridos}</td>
                            <td className="px-4 py-3 text-center text-muted-foreground">{t.saldo_golos > 0 ? `+${t.saldo_golos}` : t.saldo_golos}</td>
                            <td className="px-4 py-3 text-center font-heading text-lg font-bold text-foreground">{t.pontos}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>


          <TabsContent value="jogos">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="flex overflow-hidden rounded-lg border border-border">
                <button
                  className={`px-4 py-2 text-sm font-medium transition-colors ${jogoScope === "liga" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
                  onClick={() => setJogoScope("liga")}
                >Liga / Grupos ({nLiga})</button>
                <button
                  className={`px-4 py-2 text-sm font-medium transition-colors ${jogoScope === "eliminatorias" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
                  onClick={() => setJogoScope("eliminatorias")}
                >Eliminatórias ({nKO})</button>
              </div>
              <SearchInput placeholder="Pesquisar jogos por equipa..." onSearch={setSearchJogo} className="w-full flex-1 sm:min-w-[200px] sm:max-w-sm" />
              {canManage && jogoScope === "liga" && (
                <Button onClick={() => setShowCalDialog(true)} className="gap-2">
                  <Calendar className="h-4 w-4" /> Gerar Calendário Automático
                </Button>
              )}
              {jogoScope === "eliminatorias" && (
                <Button asChild variant="outline" className="gap-2">
                  <Link to={`/liga/${championship.id}/eliminatorias`}>
                    <Trophy className="h-4 w-4" /> Árvore de Eliminatórias
                  </Link>
                </Button>
              )}
            </div>

            <div className="space-y-3">
              {filteredJogos.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">Nenhum jogo encontrado.</p>
              ) : (
                filteredJogos.map((m: any) => (
                  <div key={m.id} className="stat-card">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 text-right">
                        <span className="text-sm font-semibold text-foreground">{m.equipa_casa?.nome}</span>
                      </div>
                      <div className="mx-6 text-center">
                        {m.status === "finalizado" ? (
                          <span className="font-heading text-2xl font-bold text-foreground">{m.resultado_casa} - {m.resultado_fora}</span>
                        ) : (
                          <span className="rounded-lg bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">{formatDate(m.data)}</span>
                        )}
                        <p className="mt-1 text-xs text-muted-foreground">{faseLabelJogo(m)}</p>
                      </div>
                      <div className="flex-1">
                        <span className="text-sm font-semibold text-foreground">{m.equipa_fora?.nome}</span>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Gavel className="h-3 w-3" />
                        {m.arbitro?.nome ? (
                          <span>{m.arbitro.nome}</span>
                        ) : (
                          <span className="italic">Sem árbitro</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => setDetalhesJogo(m)}>
                          <Eye className="h-3.5 w-3.5" /> Detalhes
                        </Button>
                        {canManage && (
                          <Button variant="default" size="sm" className="h-7 gap-1 text-xs" onClick={() => setResultadoJogo(m)}>
                            <Goal className="h-3.5 w-3.5" /> Resultado
                          </Button>
                        )}
                        {canManage && (
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEditGame(m)} title="Editar data/jornada">
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDeleteGame(m.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Generate Calendar Dialog */}
            <Dialog open={showCalDialog} onOpenChange={setShowCalDialog}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Gerar Calendário Automático</DialogTitle>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">
                  Gera confrontos ida e volta (round-robin) entre as {equipas.length} equipas deste campeonato.
                </p>
                {jogos.length > 0 && (
                  <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    ⚠️ Já existem {jogos.length} jogos neste campeonato. Será pedida confirmação antes de gerar novos.
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm text-muted-foreground">Data de início</label>
                    <Input type="date" value={calStartDate} onChange={e => setCalStartDate(e.target.value)} className="mt-1" />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">Nº de Jornadas</label>
                    <Input type="number" min={1} placeholder="Auto (ida e volta)" value={calJornadas} onChange={e => setCalJornadas(e.target.value)} className="mt-1" />
                  </div>
                </div>
                <Button onClick={handleGenerateCalendar} disabled={generatingCal || equipas.length < 2} className="w-full gap-2">
                  {generatingCal ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4" />}
                  {generatingCal ? "A gerar..." : "Gerar Calendário"}
                </Button>
                {equipas.length < 2 && (
                  <p className="text-xs text-destructive">Precisa de pelo menos 2 equipas para gerar o calendário.</p>
                )}
              </DialogContent>
            </Dialog>

            {/* Edit Game Dialog */}
            <Dialog open={!!editingGame} onOpenChange={(open) => !open && setEditingGame(null)}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Editar Jogo</DialogTitle>
                </DialogHeader>
                {editingGame && (
                  <div className="space-y-4">
                    <p className="text-sm font-medium text-foreground">
                      {editingGame.equipa_casa?.nome} vs {editingGame.equipa_fora?.nome}
                    </p>
                    <div>
                      <label className="text-sm text-muted-foreground">Data</label>
                      <Input type="date" value={editData.data} onChange={e => setEditData(p => ({ ...p, data: e.target.value }))} className="mt-1" />
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Jornada</label>
                      <Input type="number" min={1} value={editData.jornada} onChange={e => setEditData(p => ({ ...p, jornada: parseInt(e.target.value) || 1 }))} className="mt-1" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Para registar resultado, marcadores e cartões, use <strong>"Registar Resultado"</strong> na lista de jogos.
                    </p>
                    <Button onClick={handleSaveGame} disabled={updateJogo.isPending} className="w-full gap-2">
                      {updateJogo.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      Guardar Alterações
                    </Button>
                  </div>
                )}
              </DialogContent>
            </Dialog>
            <RegistarResultadoDialog jogo={resultadoJogo} onClose={() => setResultadoJogo(null)} />
            <JogoDetalhesDialog jogo={detalhesJogo} onClose={() => setDetalhesJogo(null)} />
          </TabsContent>

          <TabsContent value="equipas">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              {canManage && <EquipaDialog campeonatoId={id!} />}
              <SearchInput placeholder="Pesquisar equipas..." onSearch={setSearchEquipa} className="w-full flex-1 sm:min-w-[200px] sm:max-w-sm" />
            </div>
            {filteredEquipas.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Nenhuma equipa encontrada.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredEquipas.map((e: any) => {
                  const pos = classificacao.findIndex((c: any) => c.equipa_id === e.id) + 1;
                  return (
                    <div key={e.id} className="stat-card flex items-center justify-between gap-3">
                      <Link to={`/campeonatos/${id}/equipa/${e.id}`} className="flex flex-1 items-center gap-3 min-w-0 group">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-muted overflow-hidden">
                          {e.logotipo_url ? (
                            <img src={e.logotipo_url} alt={e.nome} className="h-full w-full object-cover" />
                          ) : (
                            <Shield className="h-6 w-6 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="truncate font-semibold text-foreground group-hover:text-primary">{e.nome}</h4>
                          <p className="truncate text-xs text-muted-foreground">{e.bairro}{pos > 0 ? ` · ${pos}º lugar` : ""}</p>
                        </div>
                      </Link>
                      {canManage && (
                        <div className="flex gap-1">
                          <EditEquipaButton equipa={e} campeonatoId={id!} />
                          <DeleteEquipaButton id={e.id} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {canManage && (
            <TabsContent value="participantes">
              <EquipasParticipantesManager campeonatoId={id!} numEquipas={championship.num_equipas} />
            </TabsContent>
          )}

          <TabsContent value="jogadores">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              {canManage && equipas.length > 0 && <JogadorDialog equipas={equipas} />}
              <SearchInput placeholder="Pesquisar jogadores..." onSearch={setSearchJogador} className="w-full flex-1 sm:min-w-[200px] sm:max-w-sm" />
            </div>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <Select value={filterPosicao} onValueChange={setFilterPosicao}>
                <SelectTrigger className="w-full sm:w-[160px]"><SelectValue placeholder="Posição" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas posições</SelectItem>
                  {POSICOES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterEquipa} onValueChange={setFilterEquipa}>
                <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="Equipa" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas equipas</SelectItem>
                  {equipas.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}
                </SelectContent>
              </Select>
              <div className="flex items-center space-x-2">
                <Checkbox id="filter-cap" checked={filterCapitao} onCheckedChange={(c) => setFilterCapitao(!!c)} />
                <label htmlFor="filter-cap" className="text-sm cursor-pointer text-muted-foreground">Só capitães</label>
              </div>
            </div>
            {campJogadores.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Nenhum jogador encontrado.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">#</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Jogador</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Equipa</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground">Posição</th>
                      {canManage && <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Ações</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {campJogadores.map((j: any) => (
                      <tr key={j.id} className="border-b border-border hover:bg-muted/30">
                        <td className="px-4 py-3 text-muted-foreground">{j.numero}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {j.foto_url ? (
                              <img src={j.foto_url} alt={j.nome} className="h-8 w-8 rounded-full object-cover" />
                            ) : (
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                                <User className="h-4 w-4 text-muted-foreground" />
                              </div>
                            )}
                            <span className="font-medium text-foreground">{j.nome}</span>
                            {j.is_capitao && (
                              <Badge variant="outline" className="gap-1 text-xs border-sport-gold text-sport-gold">
                                <Shield className="h-3 w-3" /> C
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{j.equipas?.nome}</td>
                        <td className="px-4 py-3 text-center text-muted-foreground">{j.posicao}</td>
                        {canManage && (
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-1">
                              <EditJogadorButton jogador={j} equipas={equipas} />
                              <DeleteJogadorButton id={j.id} />
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
      <Footer />
    </div>
  );
};

export default ChampionshipDetail;
