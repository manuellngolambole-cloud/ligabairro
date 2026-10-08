import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonatos, useJogos, useClassificacao } from "@/hooks/useDatabase";
import { Calendar, CheckCircle, Clock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";
import { Navigate } from "react-router-dom";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CampeonatoAdminsManager from "@/components/CampeonatoAdminsManager";
import EquipasParticipantesManager from "@/components/EquipasParticipantesManager";
import JogadoresInscritosManager from "@/components/JogadoresInscritosManager";
import ArbitragemManager from "@/components/ArbitragemManager";
import JogosManager from "@/components/JogosManager";
import { EditCampeonatoButton } from "@/components/CampeonatoForm";

const AdminCampeonatoDashboard = () => {
  const { user, role, loading } = useAuth();
  const { campeonatoAtivo, setCampeonatoAtivoById } = useCampeonatoAtivo();
  const { data: campeonatos = [] } = useCampeonatos();

  useEffect(() => {
    if (user && role === "admin_campeonato" && !campeonatoAtivo) {
      supabase.from("admins_campeonato").select("campeonato_id").eq("user_id", user.id).limit(1).maybeSingle()
        .then(({ data }) => { if (data?.campeonato_id) setCampeonatoAtivoById(data.campeonato_id); });
    }
  }, [user?.id, role, campeonatoAtivo?.id]);

  const championship = campeonatoAtivo || campeonatos.find(c => c.estado === "ativo") || campeonatos[0];
  const { data: jogos = [] } = useJogos(championship?.id);
  const { data: classificacao = [] } = useClassificacao(championship?.id);

  if (loading) return null;
  if (!user || (role !== "admin_campeonato" && role !== "superadmin")) return <Navigate to="/login" />;

  const pending = jogos.filter((m: any) => m.status === "pendente").length;
  const finished = jogos.filter((m: any) => m.status === "finalizado").length;

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="py-10" style={championship ? { background: `linear-gradient(135deg, ${championship.cor_primaria}ee, ${championship.cor_primaria}88)` } : undefined}>
        <div className="container">
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-primary-foreground">Painel do Administrador de Campeonato</h1>
          <div className="flex items-center gap-2 text-primary-foreground/70">
            <span>{championship?.nome || "Sem campeonato"}</span>
            {championship && role === "superadmin" && <span className="text-primary-foreground"><EditCampeonatoButton campeonato={championship as any} /></span>}
          </div>
        </div>
      </div>
      <div className="container py-8">
        <Tabs defaultValue="geral">
          <TabsList className="mb-6 w-full justify-start overflow-x-auto">
            {championship && <span className="sr-only">{championship.nome}</span>}
            <TabsTrigger value="geral">Geral</TabsTrigger>
            <TabsTrigger value="jogos">Jogos e Resultados</TabsTrigger>
            <TabsTrigger value="equipas">Equipas</TabsTrigger>
            <TabsTrigger value="jogadores">Jogadores</TabsTrigger>
            <TabsTrigger value="arbitragem">Arbitragem</TabsTrigger>
            <TabsTrigger value="admins">Administradores</TabsTrigger>
          </TabsList>

          <TabsContent value="geral">
            <div className="mb-8 grid gap-4 sm:grid-cols-3">
              <div className="stat-card flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"><Calendar className="h-6 w-6" /></div>
                <div><p className="text-sm text-muted-foreground">Total Jogos</p><p className="font-heading text-2xl font-bold text-foreground">{jogos.length}</p></div>
              </div>
              <div className="stat-card flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sport-gold/20 text-sport-gold"><Clock className="h-6 w-6" /></div>
                <div><p className="text-sm text-muted-foreground">Pendentes</p><p className="font-heading text-2xl font-bold text-foreground">{pending}</p></div>
              </div>
              <div className="stat-card flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"><CheckCircle className="h-6 w-6" /></div>
                <div><p className="text-sm text-muted-foreground">Finalizados</p><p className="font-heading text-2xl font-bold text-foreground">{finished}</p></div>
              </div>
            </div>
            <div className="stat-card">
              <h3 className="mb-4 font-heading text-lg font-bold text-foreground">Classificação Atual</h3>
              {classificacao.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sem dados.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-border">
                      <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">#</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Equipa</th>
                      <th className="px-3 py-2 text-center text-xs font-semibold text-muted-foreground">J</th>
                      <th className="px-3 py-2 text-center text-xs font-semibold text-foreground">PTS</th>
                    </tr></thead>
                    <tbody>
                      {classificacao.slice(0, 5).map((t: any, i: number) => (
                        <tr key={t.equipa_id} className="border-b border-border/50">
                          <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                          <td className="px-3 py-2 font-medium text-foreground">{t.nome}</td>
                          <td className="px-3 py-2 text-center text-muted-foreground">{t.jogos}</td>
                          <td className="px-3 py-2 text-center font-heading font-bold text-foreground">{t.pontos}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="jogos">
            {championship?.id && <JogosManager campeonatoId={championship.id} />}
          </TabsContent>
          <TabsContent value="equipas">
            {championship?.id && <EquipasParticipantesManager campeonatoId={championship.id} numEquipas={championship.num_equipas} />}
          </TabsContent>
          <TabsContent value="jogadores">
            {championship?.id && <JogadoresInscritosManager campeonatoId={championship.id} />}
          </TabsContent>
          <TabsContent value="arbitragem">
            {championship?.id && <ArbitragemManager campeonatoId={championship.id} />}
          </TabsContent>

          <TabsContent value="admins">
            {championship?.id ? (
              <CampeonatoAdminsManager campeonatoId={championship.id} />
            ) : (
              <p className="text-sm text-muted-foreground">Selecione um campeonato.</p>
            )}
          </TabsContent>
        </Tabs>
      </div>
      <Footer />
    </div>
  );
};

export default AdminCampeonatoDashboard;
