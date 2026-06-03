import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Trophy, Users, Calendar, BarChart3, Shield, Zap, Eye, Goal } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonatos, useJogos } from "@/hooks/useDatabase";
import { useAuth } from "@/contexts/AuthContext";
import RegistarResultadoDialog from "@/components/RegistarResultadoDialog";
import JogoDetalhesDialog from "@/components/JogoDetalhesDialog";
import { formatDate } from "@/lib/formatDate";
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
          <Trophy className="h-4 w-4" /> Futebol de Rua • Luanda
        </div>
        <h1 className="mb-6 font-heading text-5xl font-bold leading-tight tracking-tight text-primary-foreground md:text-7xl">
          Liga<span className="block text-primary"> Bairro</span>
        </h1>
        <p className="mb-8 max-w-lg text-lg leading-relaxed text-primary-foreground/70">
          A plataforma digital que profissionaliza os campeonatos de futebol de rua em Luanda.
          Classificações automáticas, resultados em tempo real e total transparência.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link to="/campeonatos"><Button variant="hero" size="lg">Ver Campeonatos</Button></Link>
          <Link to="/login"><Button variant="hero-outline" size="lg">Área de Gestão</Button></Link>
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
        <h2 className="mb-3 font-heading text-3xl font-bold text-foreground md:text-4xl">Futebol Organizado</h2>
        <p className="mx-auto max-w-xl text-muted-foreground">Tudo o que precisa para gerir campeonatos de bairro com profissionalismo.</p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f, i) => (
          <div key={f.title} className="stat-card group cursor-default">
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
  const { data: jogos = [] } = useJogos();
  const { role } = useAuth();
  const canManage = role === "admin" || role === "delegado";
  const recent = [...jogos].filter((m: any) => m.status === "finalizado").reverse().slice(0, 4);
  const pending = jogos.filter((m: any) => m.status === "pendente").slice(0, 2);
  const [resultadoJogo, setResultadoJogo] = useState<any>(null);
  const [detalhesJogo, setDetalhesJogo] = useState<any>(null);

  if (recent.length === 0 && pending.length === 0) return null;

  const CampBadge = ({ m }: { m: any }) => (
    <Link
      to={`/campeonatos/${m.campeonato?.id || m.campeonato_id}`}
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-foreground hover:opacity-90"
      style={{ backgroundColor: m.campeonato?.cor_primaria || "hsl(var(--primary))" }}
      title={m.campeonato?.nome}
    >
      <Trophy className="h-2.5 w-2.5" />
      <span className="max-w-[140px] truncate">{m.campeonato?.nome || "Campeonato"}</span>
    </Link>
  );

  return (
    <section className="py-20">
      <div className="container">
        <div className="mb-12 text-center">
          <h2 className="mb-3 font-heading text-3xl font-bold text-foreground md:text-4xl">Resultados Recentes</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pending.map((m: any) => (
            <div key={m.id} className="stat-card border-2 border-dashed border-primary/30">
              <div className="mb-3 flex items-center justify-between gap-2">
                <CampBadge m={m} />
                <span className="text-xs font-medium text-muted-foreground">Jornada {m.jornada}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">{m.equipa_casa?.nome}</span>
                <span className="font-heading text-lg text-muted-foreground">vs</span>
                <span className="text-sm font-semibold text-foreground">{m.equipa_fora?.nome}</span>
              </div>
              <p className="mt-2 text-center text-xs text-muted-foreground">{formatDate(m.data)}</p>
              <div className="mt-3 flex items-center justify-end gap-1 border-t border-border pt-2">
                <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => setDetalhesJogo(m)}>
                  <Eye className="h-3 w-3" /> Detalhes
                </Button>
                {canManage && (
                  <Button variant="default" size="sm" className="h-7 gap-1 text-xs" onClick={() => setResultadoJogo(m)}>
                    <Goal className="h-3 w-3" /> Registar resultado
                  </Button>
                )}
              </div>
            </div>
          ))}
          {recent.map((m: any) => (
            <div key={m.id} className="stat-card">
              <div className="mb-3 flex items-center justify-between gap-2">
                <CampBadge m={m} />
                <span className="text-xs font-medium text-muted-foreground">Jornada {m.jornada}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">{m.equipa_casa?.nome}</span>
                <span className="font-heading text-2xl font-bold text-foreground">{m.resultado_casa} - {m.resultado_fora}</span>
                <span className="text-sm font-semibold text-foreground">{m.equipa_fora?.nome}</span>
              </div>
              <div className="mt-3 flex items-center justify-end gap-1 border-t border-border pt-2">
                <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => setDetalhesJogo(m)}>
                  <Eye className="h-3 w-3" /> Detalhes
                </Button>
                {canManage && (
                  <Button variant="outline" size="sm" className="h-7 gap-1 text-xs" onClick={() => setResultadoJogo(m)}>
                    <Goal className="h-3 w-3" /> Editar resultado
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link to="/campeonatos"><Button variant="outline" size="lg">Ver Todos os Jogos</Button></Link>
        </div>
      </div>
      <RegistarResultadoDialog jogo={resultadoJogo} onClose={() => setResultadoJogo(null)} />
      <JogoDetalhesDialog jogo={detalhesJogo} onClose={() => setDetalhesJogo(null)} />
    </section>
  );
};

const ActiveChampionships = () => {
  const { data: campeonatos = [] } = useCampeonatos();
  const active = campeonatos.filter(c => c.estado === "ativo");
  if (active.length === 0) return null;

  return (
    <section className="bg-muted/30 py-20">
      <div className="container">
        <div className="mb-12 text-center">
          <h2 className="mb-3 font-heading text-3xl font-bold text-foreground md:text-4xl">Campeonatos Ativos</h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {active.map((c) => (
            <Link key={c.id} to={`/campeonatos/${c.id}`}>
              <div className="stat-card group border-l-4 transition-all" style={{ borderLeftColor: c.cor_primaria }}>
                <h3 className="mb-1 font-heading text-lg font-bold text-foreground group-hover:text-primary">{c.nome}</h3>
                <p className="mb-4 text-sm text-muted-foreground">{c.bairro} • {c.epoca}</p>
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
