import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonatos, useEquipas, useJogos, useProfiles, useAdminsCampeonato, useCreateAdminCampeonato, useDeleteAdminCampeonato, useArbitros, useBulkCreateJogadores, useBulkCreateJogos } from "@/hooks/useDatabase";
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
import { generateRoundRobin } from "@/utils/generateCalendar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import LicencaManager from "@/components/LicencaManager";


const AdminDashboard = () => {
  const { user, role, loading } = useAuth();
  const { data: campeonatos = [] } = useCampeonatos();
  const { data: equipas = [] } = useEquipas();
  const { data: jogos = [] } = useJogos();
  const { data: profiles = [] } = useProfiles();
  const { data: adminsCampeonato = [] } = useAdminsCampeonato();
  const { data: arbitros = [] } = useArbitros();
  const createAdminCampeonato = useCreateAdminCampeonato();
  const deleteAdminCampeonato = useDeleteAdminCampeonato();
  const bulkCreateJogadores = useBulkCreateJogadores();
  const bulkCreateJogos = useBulkCreateJogos();
  const { toast } = useToast();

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
    const campEquipas = equipas.filter(e => e.campeonato_id === calCampId);
    if (campEquipas.length < 2) {
      toast({ title: "O campeonato precisa de pelo menos 2 equipas", variant: "destructive" });
      return;
    }
    setGeneratingCal(true);
    try {
      const matches = generateRoundRobin(campEquipas.map(e => e.id), calStartDate);
      const inserts = matches.map(m => ({
        campeonato_id: calCampId,
        equipa_casa_id: m.equipa_casa_id,
        equipa_fora_id: m.equipa_fora_id,
        jornada: m.jornada,
        data: m.data,
        status: "pendente" as const,
        created_by: user?.id,
      }));
      await bulkCreateJogos.mutateAsync(inserts);
      toast({ title: `${matches.length} jogos gerados automaticamente!` });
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
          <TabsList className="mb-6 w-full justify-start flex-wrap">
            <TabsTrigger value="geral">Geral</TabsTrigger>
            <TabsTrigger value="licencas">Licenças</TabsTrigger>
            <TabsTrigger value="gerar">Geração Auto</TabsTrigger>
            <TabsTrigger value="arbitros">Árbitros</TabsTrigger>
            <TabsTrigger value="admins_campeonato">Administradores</TabsTrigger>
          </TabsList>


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
                <p className="mb-4 text-sm text-muted-foreground">Gera confrontos ida e volta (round-robin) entre todas as equipas.</p>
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
            <div className="stat-card">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-heading text-lg font-bold text-foreground flex items-center gap-2">
                  <Gavel className="h-5 w-5" /> Árbitros
                </h3>
                <ArbitroDialog />
              </div>
              {arbitros.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum árbitro registado.</p>
              ) : (
                <div className="space-y-2">
                  {arbitros.map((a: any) => (
                    <div key={a.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3">
                      <div className="flex items-center gap-3">
                        {a.foto_url ? (
                          <img src={a.foto_url} alt={a.nome} className="h-10 w-10 rounded-full object-cover" />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                            <User className="h-5 w-5 text-muted-foreground" />
                          </div>
                        )}
                        <div>
                          <span className="text-sm font-medium text-foreground">{a.nome}</span>
                          {a.telefone && <p className="text-xs text-muted-foreground">{a.telefone}</p>}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <EditArbitroButton arbitro={a} />
                        <DeleteArbitroButton id={a.id} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="admins_campeonato">
            <div className="stat-card">
              <h3 className="mb-4 font-heading text-lg font-bold text-foreground flex items-center gap-2">
                <UserPlus className="h-5 w-5" /> Gestão de Administradores
              </h3>
              <div className="mb-4 flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[180px]">
                  <SearchInput placeholder="Pesquisar utilizador..." onSearch={setSearchUser} />
                </div>
                <Select value={selectedUser} onValueChange={setSelectedUser}>
                  <SelectTrigger className="w-[200px]"><SelectValue placeholder="Utilizador" /></SelectTrigger>
                  <SelectContent>
                    {filteredProfiles.map((p: any) => (
                      <SelectItem key={p.id} value={p.id}>{p.nome} ({p.email})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={selectedCamp} onValueChange={setSelectedCamp}>
                  <SelectTrigger className="w-[200px]"><SelectValue placeholder="Campeonato" /></SelectTrigger>
                  <SelectContent>
                    {campeonatos.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button onClick={handleAddAdminCampeonato} disabled={createAdminCampeonato.isPending} size="sm" className="gap-2">
                  {createAdminCampeonato.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                  Adicionar Administrador
                </Button>
              </div>
              {adminsCampeonato && adminsCampeonato.length > 0 ? (
                <div className="space-y-2">
                  {adminsCampeonato.map((d: any) => (
                    <div key={d.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3">
                      <div>
                        <span className="text-sm font-medium text-foreground">{d.profiles?.nome ?? "Utilizador"}</span>
                        <span className="ml-2 text-xs text-muted-foreground">{d.profiles?.email}</span>
                        <span className="ml-3 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{d.campeonatos?.nome}</span>
                      </div>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"
                        onClick={async () => {
                          if (confirm("Remover administrador?")) {
                            try { await deleteAdminCampeonato.mutateAsync(d.id); toast({ title: "Administrador removido" }); }
                            catch (err: any) { toast({ title: "Erro", description: err.message, variant: "destructive" }); }
                          }
                        }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum administrador atribuído.</p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
      <Footer />
    </div>
  );
};

export default AdminDashboard;
