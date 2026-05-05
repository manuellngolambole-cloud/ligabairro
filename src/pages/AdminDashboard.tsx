import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { mockChampionships, mockTeams, mockMatches } from "@/data/mockData";
import { Trophy, Users, Calendar, Activity, TrendingUp } from "lucide-react";

const stats = [
  { label: "Campeonatos", value: mockChampionships.length, icon: Trophy, color: "bg-primary/10 text-primary" },
  { label: "Equipas", value: mockTeams.length, icon: Users, color: "bg-accent/10 text-accent" },
  { label: "Jogos", value: mockMatches.length, icon: Calendar, color: "bg-sport-gold/20 text-sport-gold" },
  { label: "Ativos", value: mockChampionships.filter(c => c.estado === "ativo").length, icon: Activity, color: "bg-primary/10 text-primary" },
];

const AdminDashboard = () => (
  <div className="min-h-screen">
    <Navbar />
    <div className="hero-gradient py-10">
      <div className="container">
        <h1 className="font-heading text-3xl font-bold text-primary-foreground">
          Dashboard Admin
        </h1>
        <p className="text-primary-foreground/70">Visão geral do sistema</p>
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

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="stat-card">
          <h3 className="mb-4 font-heading text-lg font-bold text-foreground">Jogos Recentes</h3>
          <div className="space-y-3">
            {mockMatches.filter(m => m.status === "finalizado").slice(0, 4).map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3">
                <span className="text-sm font-medium text-foreground">{m.equipaCasaNome}</span>
                <span className="font-heading text-lg font-bold text-foreground">{m.resultadoCasa} - {m.resultadoFora}</span>
                <span className="text-sm font-medium text-foreground">{m.equipaForaNome}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="stat-card">
          <h3 className="mb-4 font-heading text-lg font-bold text-foreground">Campeonatos</h3>
          <div className="space-y-3">
            {mockChampionships.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: c.corPrimaria }} />
                  <span className="text-sm font-medium text-foreground">{c.name}</span>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${c.estado === "ativo" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                  {c.estado}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
    <Footer />
  </div>
);

export default AdminDashboard;
