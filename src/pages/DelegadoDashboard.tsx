import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { mockChampionships, mockTeams, mockMatches } from "@/data/mockData";
import { Trophy, Calendar, CheckCircle, Clock } from "lucide-react";

const DelegadoDashboard = () => {
  const championship = mockChampionships[0];
  const teams = mockTeams.filter(t => t.campeonatoId === championship.id).sort((a, b) => b.pontos - a.pontos);
  const matches = mockMatches.filter(m => m.campeonatoId === championship.id);
  const pending = matches.filter(m => m.status === "pendente").length;
  const finished = matches.filter(m => m.status === "finalizado").length;

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="py-10" style={{ background: `linear-gradient(135deg, ${championship.corPrimaria}ee, ${championship.corPrimaria}88)` }}>
        <div className="container">
          <h1 className="font-heading text-3xl font-bold text-primary-foreground">
            Dashboard Delegado
          </h1>
          <p className="text-primary-foreground/70">{championship.name}</p>
        </div>
      </div>
      <div className="container py-8">
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="stat-card flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Calendar className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Jogos</p>
              <p className="font-heading text-2xl font-bold text-foreground">{matches.length}</p>
            </div>
          </div>
          <div className="stat-card flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sport-gold/20 text-sport-gold">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Pendentes</p>
              <p className="font-heading text-2xl font-bold text-foreground">{pending}</p>
            </div>
          </div>
          <div className="stat-card flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <CheckCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Finalizados</p>
              <p className="font-heading text-2xl font-bold text-foreground">{finished}</p>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <h3 className="mb-4 font-heading text-lg font-bold text-foreground">Classificação Atual</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">#</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Equipa</th>
                  <th className="px-3 py-2 text-center text-xs font-semibold text-muted-foreground">J</th>
                  <th className="px-3 py-2 text-center text-xs font-semibold text-foreground">PTS</th>
                </tr>
              </thead>
              <tbody>
                {teams.slice(0, 5).map((t, i) => (
                  <tr key={t.id} className="border-b border-border/50">
                    <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                    <td className="px-3 py-2 font-medium text-foreground">{t.nome}</td>
                    <td className="px-3 py-2 text-center text-muted-foreground">{t.jogos}</td>
                    <td className="px-3 py-2 text-center font-heading font-bold text-foreground">{t.pontos}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default DelegadoDashboard;
