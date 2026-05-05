import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Trophy, Users, Calendar, BarChart3, Shield, Zap } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { mockChampionships, mockMatches } from "@/data/mockData";
import heroImage from "@/assets/hero-football.jpg";

const HeroSection = () => (
  <section className="relative min-h-[85vh] overflow-hidden">
    <div className="absolute inset-0">
      <img src={heroImage} alt="Futebol de rua em Luanda" className="h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-sport-dark/95 via-sport-dark/80 to-sport-dark/40" />
    </div>
    <div className="container relative z-10 flex min-h-[85vh] items-center py-20">
      <div className="max-w-2xl animate-fade-in-up">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary-foreground">
          <Trophy className="h-4 w-4" />
          Futebol de Rua • Luanda
        </div>
        <h1 className="mb-6 font-heading text-5xl font-bold leading-tight tracking-tight text-primary-foreground md:text-7xl">
          Liga
          <span className="block text-primary"> Bairro</span>
        </h1>
        <p className="mb-8 max-w-lg text-lg leading-relaxed text-primary-foreground/70">
          A plataforma digital que profissionaliza os campeonatos de futebol de rua em Luanda.
          Classificações automáticas, resultados em tempo real e total transparência.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link to="/campeonatos">
            <Button variant="hero" size="lg">
              Ver Campeonatos
            </Button>
          </Link>
          <Link to="/login">
            <Button variant="hero-outline" size="lg">
              Área de Gestão
            </Button>
          </Link>
        </div>
      </div>
    </div>
  </section>
);

const features = [
  { icon: Trophy, title: "Campeonatos", desc: "Organize torneios com estrutura profissional e classificação automática." },
  { icon: BarChart3, title: "Classificação", desc: "Tabelas atualizadas automaticamente com critérios de desempate." },
  { icon: Calendar, title: "Jogos", desc: "Calendário completo com resultados em tempo real." },
  { icon: Users, title: "Equipas", desc: "Registe equipas e jogadores com estatísticas completas." },
  { icon: Shield, title: "Auditoria", desc: "Histórico completo de todas as alterações para total transparência." },
  { icon: Zap, title: "Rápido", desc: "Optimizado para baixo consumo de dados, ideal para Angola." },
];

const FeaturesSection = () => (
  <section className="bg-muted/30 py-20">
    <div className="container">
      <div className="mb-12 text-center">
        <h2 className="mb-3 font-heading text-3xl font-bold text-foreground md:text-4xl">
          Futebol Organizado
        </h2>
        <p className="mx-auto max-w-xl text-muted-foreground">
          Tudo o que precisa para gerir campeonatos de bairro com profissionalismo.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f, i) => (
          <div
            key={f.title}
            className="stat-card group cursor-default"
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <f.icon className="h-6 w-6" />
            </div>
            <h3 className="mb-2 font-heading text-lg font-semibold text-foreground">{f.title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const LiveMatchesSection = () => {
  const recentMatches = mockMatches.filter(m => m.status === "finalizado").slice(0, 4);
  const pendingMatches = mockMatches.filter(m => m.status === "pendente").slice(0, 2);

  return (
    <section className="py-20">
      <div className="container">
        <div className="mb-12 text-center">
          <h2 className="mb-3 font-heading text-3xl font-bold text-foreground md:text-4xl">
            Resultados Recentes
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pendingMatches.map((m) => (
            <div key={m.id} className="stat-card border-2 border-dashed border-primary/30">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Jornada {m.jornada}</span>
                <span className="badge-live">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                  Próximo
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">{m.equipaCasaNome}</span>
                <span className="font-heading text-lg text-muted-foreground">vs</span>
                <span className="text-sm font-semibold text-foreground">{m.equipaForaNome}</span>
              </div>
              <p className="mt-2 text-center text-xs text-muted-foreground">{m.data}</p>
            </div>
          ))}
          {recentMatches.map((m) => (
            <div key={m.id} className="stat-card">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Jornada {m.jornada}</span>
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                  Finalizado
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">{m.equipaCasaNome}</span>
                <span className="font-heading text-2xl font-bold text-foreground">
                  {m.resultadoCasa} - {m.resultadoFora}
                </span>
                <span className="text-sm font-semibold text-foreground">{m.equipaForaNome}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link to="/campeonatos">
            <Button variant="outline" size="lg">Ver Todos os Jogos</Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

const ActiveChampionships = () => {
  const active = mockChampionships.filter(c => c.estado === "ativo");
  return (
    <section className="bg-muted/30 py-20">
      <div className="container">
        <div className="mb-12 text-center">
          <h2 className="mb-3 font-heading text-3xl font-bold text-foreground md:text-4xl">
            Campeonatos Ativos
          </h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {active.map((c) => (
            <Link key={c.id} to={`/campeonatos/${c.id}`}>
              <div className="stat-card group border-l-4 transition-all" style={{ borderLeftColor: c.corPrimaria }}>
                <h3 className="mb-1 font-heading text-lg font-bold text-foreground group-hover:text-primary">
                  {c.name}
                </h3>
                <p className="mb-4 text-sm text-muted-foreground">{c.bairro} • {c.epoca}</p>
                <div className="flex gap-4 text-sm">
                  <span className="text-muted-foreground">
                    <strong className="text-foreground">{c.totalEquipas}</strong> equipas
                  </span>
                  <span className="text-muted-foreground">
                    <strong className="text-foreground">{c.totalJogos}</strong> jogos
                  </span>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">Delegado: {c.delegadoNome}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

const Index = () => (
  <div className="min-h-screen">
    <Navbar />
    <HeroSection />
    <FeaturesSection />
    <LiveMatchesSection />
    <ActiveChampionships />
    <Footer />
  </div>
);

export default Index;
