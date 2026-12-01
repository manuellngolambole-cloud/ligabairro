import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonatos, useEquipas, useJogos, useProfiles, useAdminsCampeonato, useCreateAdminCampeonato, useDeleteAdminCampeonato, useArbitrosAdmin, useBulkCreateJogadores, useBulkCreateJogos } from "@/hooks/useDatabase";
import { CampeonatoWizardDialog } from "@/components/CampeonatoWizard";
import { ArbitroDialog, EditArbitroButton, DeleteArbitroButton } from "@/components/ArbitroForm";
import { Trophy, Users, Calendar, Activity, UserPlus, Trash2, Loader2, Wand2, Gavel, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import SearchInput from "@/components/SearchInput";
import { generatePlayers } from "@/utils/generatePlayers";
import { gerarCalendarioCampeonato } from "@/utils/calendarEngine";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import LicencaManager from "@/components/LicencaManager";
import AdminsManager from "@/components/AdminsManager";
import ArbitrosManager from "@/components/ArbitrosManager";
import { EditCampeonatoButton } from "@/components/CampeonatoForm";
import EquipasPlanteisManager from "@/components/EquipasPlanteisManager";
import { useDeleteCampeonato } from "@/hooks/useDatabase";
import { Link } from "react-router-dom";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";



const AdminDashboard = () => {
  const { user, role, loading } = useAuth();
  const { data: campeonatos = [] } = useCampeonatos();
  const { data: equipas = [] } = useEquipas();
  const { data: jogos = [] } = useJogos();
  const { data: profiles = [] } = useProfiles();
  const { data: adminsCampeonato = [] } = useAdminsCampeonato();
  const { data: arbitros = [] } = useArbitrosAdmin();
  const createAdminCampeonato = useCreateAdminCampeonato();
  const deleteAdminCampeonato = useDeleteAdminCampeonato();
  const bulkCreateJogadores = useBulkCreateJogadores();
  const bulkCreateJogos = useBulkCreateJogos();
  const { toast } = useToast();
  const deleteCampeonato = useDeleteCampeonato();
  const [campParaEliminar, setCampParaEliminar] = useState<any>(null);
  const [confirmNome, setConfirmNome] = useState("");

  const [selectedUser, setSelectedUser] = useState("");
  const [selectedCamp, setSelectedCamp] = useState("");
  const [searchUser, setSearchUser] = useState("");

  // Generate players state
  const [genEquipaId, setGenEquipaId] = useState("");
  const [genCampId, setGenCampId] = useState("");
  const [generating, setGenerating] = useState(false);

  // Generate calendar state
  const [calCampId, setCalCampId] = useState("");
  const [calStartDate, setCalStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [generatingCal, setGeneratingCal] = useState(false);

  if (loading) return null;
  if (!user || role !== "superadmin") return <Navigate to="/login" />;

  const stats = [
    { label: "Campeonatos", value: campeonatos.length, icon: Trophy, color: "bg-primary/10 text-primary" },
    { label: "Equipas", value: equipas.length, icon: Users, color: "bg-accent/10 text-accent" },
    { label: "Jogos", value: jogos.length, icon: Calendar, color: "bg-sport-gold/20 text-sport-gold" },
    { label: "Árbitros", value: arbitros.length, icon: Gavel, color: "bg-primary/10 text-primary" },
  ];

  const handleAddAdminCampeonato = async () => {
    if (!selectedUser || !selectedCamp) {
      toast({ title: "Selecione utilizador e campeonato", variant: "destructive" });
      return;
    }
    try {
      await createAdminCampeonato.mutateAsync({ user_id: selectedUser, campeonato_id: selectedCamp });
      toast({ title: "Administrador adicionado!" });
      setSelectedUser("");
      setSelectedCamp("");
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const handleGeneratePlayers = async () => {
    if (!genEquipaId) {
      toast({ title: "Selecione uma equipa", variant: "destructive" });
      return;
    }
    setGenerating(true);
    try {
      const players = generatePlayers();
      const inserts = players.map(p => ({ ...p, equipa_id: genEquipaId }));
      await bulkCreateJogadores.mutateAsync(inserts);
      toast({ title: `${players.length} jogadores gerados com sucesso!` });
      setGenEquipaId("");
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateCalendar = async () => {
    if (!calCampId) {
      toast({ title: "Selecione um campeonato", variant: "destructive" });
      return;
    }
    const campeonato = campeonatos.find(c => c.id === calCampId);
    const campEquipas = equipas.filter(e => e.campeonato_id === calCampId);
    setGeneratingCal(true);
    try {
      const { matches, error, tipo } = gerarCalendarioCampeonato({
        campeonato: (campeonato ?? {}) as any,
        equipas: campEquipas as any,
        startDate: calStartDate,
      });
      if (error) {
        toast({ title: "Não foi possível gerar", description: error, variant: "destructive" });
        return;
      }
      const inserts = matches.map(m => ({
        campeonato_id: calCampId,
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
      setCalCampId("");
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setGeneratingCal(false);
    }
  };

  const filteredProfiles = profiles.filter((p: any) =>
    !searchUser || p.nome?.toLowerCase().includes(searchUser.toLowerCase()) || p.email?.toLowerCase().includes(searchUser.toLowerCase())
  );

  const campEquipasForGen = genCampId ? equipas.filter(e => e.campeonato_id === genCampId) : [];

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="hero-gradient py-10">
        <div className="container flex items-center justify-between">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-primary-foreground">Painel do SuperAdministrador</h1>
            <p className="text-primary-foreground/70">Gestão global da plataforma</p>
          </div>
          <CampeonatoWizardDialog />
        </div>
      </div>
      <div className="container py-8">
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="stat-card flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${s.color}`}>
                <s.icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{s.label}</p>
                <p className="font-heading text-2xl font-bold text-foreground">{s.value}</p>
              </div>
            </div>
          ))}
        </div>

        <Tabs defaultValue="geral">
          <TabsList className="mb-6 w-full justify-start overflow-x-auto">
            <TabsTrigger value="geral">Geral</TabsTrigger>
            <TabsTrigger value="campeonatos">Campeonatos</TabsTrigger>
            <TabsTrigger value="equipas_global">Equipas e Plantéis</TabsTrigger>
            <TabsTrigger value="licencas">Licenças</TabsTrigger>
            <TabsTrigger value="gerar">Geração Auto</TabsTrigger>
            <TabsTrigger value="arbitros">Árbitros</TabsTrigger>
            <TabsTrigger value="admins_campeonato">Administradores</TabsTrigger>
          </TabsList>


          <TabsContent value="equipas_global"><EquipasPlanteisManager /></TabsContent>
          <TabsContent value="geral">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="stat-card">
                <h3 className="mb-4 font-heading text-lg font-bold text-foreground">Jogos Recentes</h3>
                <div className="space-y-3">
                  {jogos.filter((m: any) => m.status === "finalizado").slice(0, 4).map((m: any) => (
                    <div key={m.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3">
                      <span className="text-sm font-medium text-foreground">{m.equipa_casa?.nome}</span>
                      <span className="font-heading text-lg font-bold text-foreground">{m.resultado_casa} - {m.resultado_fora}</span>
                      <span className="text-sm font-medium text-foreground">{m.equipa_fora?.nome}</span>
                    </div>
                  ))}
                  {jogos.filter((m: any) => m.status === "finalizado").length === 0 && (
                    <p className="text-sm text-muted-foreground">Nenhum jogo finalizado.</p>
                  )}
                </div>
              </div>
              <div className="stat-card">
                <h3 className="mb-4 font-heading text-lg font-bold text-foreground">Campeonatos</h3>
                <div className="space-y-3">
                  {campeonatos.map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3">
                      <div className="flex items-center gap-3">
                        {c.logotipo_url ? (
                          <img src={c.logotipo_url} alt="" className="h-6 w-6 rounded object-cover" />
                        ) : (
                          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: c.cor_primaria }} />
                        )}
                        <span className="text-sm font-medium text-foreground">{c.nome}</span>
                      </div>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${c.estado === "ativo" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>{c.estado}</span>
                    </div>
                  ))}
                  {campeonatos.length === 0 && <p className="text-sm text-muted-foreground">Nenhum campeonato.</p>}
                </div>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="campeonatos">
            <div className="stat-card p-3 sm:p-4">
              <h3 className="mb-3 font-heading text-lg font-bold text-foreground">Gerir campeonatos</h3>
              <ul className="divide-y divide-border">
                {campeonatos.map((c) => (
                  <li key={c.id} className="flex items-center gap-2 py-2">
                    {c.logotipo_url ? <img src={c.logotipo_url} alt="" className="h-8 w-8 shrink-0 rounded object-cover" /> : <Trophy className="h-6 w-6 shrink-0 text-muted-foreground" />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{c.nome}</p>
                      <p className="truncate text-xs text-muted-foreground">{c.bairro} · {c.epoca} · {c.estado}</p>
                    </div>
                    <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex"><Link to={`/liga/${c.id}/dashboard`}>Painel</Link></Button>
                    <EditCampeonatoButton campeonato={c} />
                    <Button variant="ghost" size="icon" className="text-destructive" title="Eliminar campeonato" onClick={() => { setCampParaEliminar(c); setConfirmNome(""); }}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
                {campeonatos.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">Nenhum campeonato.</li>}
              </ul>
            </div>
            <AlertDialog open={!!campParaEliminar} onOpenChange={(o) => !o && setCampParaEliminar(null)}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Eliminar "{campParaEliminar?.nome}"?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Serão apagados definitivamente todos os jogos, resultados, golos, cartões, suspensões, grupos, inscrições, licença e administradores desta edição. As equipas, jogadores e árbitros continuam na plataforma. Escreva o nome do campeonato para confirmar.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <Input value={confirmNome} onChange={(e) => setConfirmNome(e.target.value)} placeholder={campParaEliminar?.nome} />
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={confirmNome.trim() !== campParaEliminar?.nome?.trim() || deleteCampeonato.isPending}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={async () => {
                      try { await deleteCampeonato.mutateAsync(campParaEliminar.id); toast({ title: "Campeonato eliminado" }); setCampParaEliminar(null); }
                      catch (err: any) { toast({ title: "Erro", description: err.message, variant: "destructive" }); }
                    }}
                  >
                    Eliminar definitivamente
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </TabsContent>

          <TabsContent value="licencas">
            <LicencaManager />
          </TabsContent>

          <TabsContent value="gerar">

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Generate Players */}
              <div className="stat-card">
                <h3 className="mb-4 font-heading text-lg font-bold text-foreground flex items-center gap-2">
                  <Wand2 className="h-5 w-5" /> Gerar Jogadores Automaticamente
                </h3>
                <p className="mb-4 text-sm text-muted-foreground">Gera 12-15 jogadores com nomes angolanos e posições variadas.</p>
                <div className="space-y-3">
                  <Select value={genCampId} onValueChange={(v) => { setGenCampId(v); setGenEquipaId(""); }}>
                    <SelectTrigger><SelectValue placeholder="Selecionar campeonato" /></SelectTrigger>
                    <SelectContent>
                      {campeonatos.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {genCampId && (
                    <Select value={genEquipaId} onValueChange={setGenEquipaId}>
                      <SelectTrigger><SelectValue placeholder="Selecionar equipa" /></SelectTrigger>
                      <SelectContent>
                        {campEquipasForGen.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )}
                  <Button onClick={handleGeneratePlayers} disabled={generating || !genEquipaId} className="w-full gap-2">
                    {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                    Gerar Jogadores
                  </Button>
                </div>
              </div>

              {/* Generate Calendar */}
              <div className="stat-card">
                <h3 className="mb-4 font-heading text-lg font-bold text-foreground flex items-center gap-2">
                  <Calendar className="h-5 w-5" /> Gerar Calendário Automático
                </h3>
                <p className="mb-4 text-sm text-muted-foreground">Gera os jogos de acordo com o formato configurado no campeonato (liga, grupos ou eliminatória direta).</p>
                <div className="space-y-3">
                  <Select value={calCampId} onValueChange={setCalCampId}>
                    <SelectTrigger><SelectValue placeholder="Selecionar campeonato" /></SelectTrigger>
                    <SelectContent>
                      {campeonatos.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <div>
                    <label className="text-sm text-muted-foreground">Data de início</label>
                    <input
                      type="date"
                      value={calStartDate}
                      onChange={e => setCalStartDate(e.target.value)}
                      className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                    />
                  </div>
                  <Button onClick={handleGenerateCalendar} disabled={generatingCal || !calCampId} className="w-full gap-2">
                    {generatingCal ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4" />}
                    Gerar Calendário
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="arbitros">
            <ArbitrosManager />
          </TabsContent>


          <TabsContent value="admins_campeonato">
            <AdminsManager />
          </TabsContent>
        </Tabs>
      </div>
      <Footer />
    </div>
  );
};

export default AdminDashboard;
