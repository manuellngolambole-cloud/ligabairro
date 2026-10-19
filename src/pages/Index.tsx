import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Trophy, Users, Calendar, BarChart3, Shield, Zap, Eye, Goal } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonatos, useJogos, useClassificacao } from "@/hooks/useDatabase";
import CampeaoDestaque from "@/components/CampeaoDestaque";
import { determinarCampeao } from "@/lib/campeao";
import { useAuth } from "@/contexts/AuthContext";
import RegistarResultadoDialog from "@/components/RegistarResultadoDialog";
import JogoDetalhesDialog from "@/components/JogoDetalhesDialog";
import { formatDate } from "@/lib/formatDate";
import heroImage from "@/assets/hero-football.jpg";

const slogans = [
  // Futebol
  "⚽ Futebol é vida",
  "⚽ O talento nasce no bairro",
  "⚽ Onde há uma bola, há um sonho",
  "⚽ Cada jogo conta uma história",
  "⚽ O futebol une comunidades",
  // Raiz
  "🔥 Isto é futebol de bairro",
  "🔥 Isto é pelada séria",
  "🔥 O gueto também produz craques",
  "🔥 A paixão pelo futebol mora aqui",
  "🔥 O bairro joga. A LIGA BAIRRO organiza",
  "🔥 O campeonato passa. A história fica",
  // Comerciais
  "🏆 Organize o seu campeonato com profissionalismo",
  "🏆 Classificação automática em tempo real",
  "🏆 Artilharia atualizada automaticamente",
  "🏆 Gestão completa de equipas e jogadores",
  "🏆 Solicite a licença do seu campeonato",
];

const HeroSection = () => (
  <section className="relative min-h-[72svh] overflow-hidden sm:min-h-[88vh]">
    <div className="absolute inset-0">
      <img src={heroImage} alt="Futebol de rua em Angola" className="h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-sport-dark/95 via-sport-dark/80 to-sport-dark/30" />
    </div>

    {/* Angola flag accent stripe */}
    <div className="flag-stripe absolute top-0 left-0 right-0 h-1 z-10" />

    <div className="container relative z-10 flex min-h-[72svh] items-center py-10 sm:min-h-[88vh] sm:py-20">
      <div className="max-w-2xl animate-fade-in-up">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs sm:text-sm font-medium text-primary-foreground backdrop-blur">
          <span className="inline-block h-2 w-2 rounded-full bg-destructive animate-pulse" />
          <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Futebol de Rua • Em desenvolvimento
        </div>
        <h1 className="mb-4 font-heading text-4xl font-bold leading-[1.05] tracking-tight text-primary-foreground sm:text-6xl md:text-7xl lg:text-8xl">
          Liga
          <span className="block text-shine">Bairro</span>
        </h1>
        <p className="mb-3 text-base sm:text-lg font-semibold text-primary">
          <span className="text-shine">{slogans[0]}</span>
        </p>
        <p className="mb-6 max-w-lg text-sm leading-relaxed text-primary-foreground/80 sm:mb-8 sm:text-base md:text-lg">
          A plataforma que profissionaliza os campeonatos do gueto.
          Classificações ao vivo, resultados na hora, e o orgulho do bairro em primeiro lugar. ⚽🔥
        </p>
        <div className="flex flex-wrap gap-3 sm:gap-4">
          <Link to="/campeonatos"><Button variant="hero" size="lg" className="hover-scale">Ver Campeonatos</Button></Link>
          <Link to="/login"><Button variant="hero-outline" size="lg" className="hover-scale">Área de Gestão</Button></Link>
        </div>
      </div>
    </div>

    {/* ticker */}
    <div className="absolute bottom-0 left-0 right-0 z-10 overflow-hidden border-t border-primary/30 bg-sport-dark/80 py-2 backdrop-blur">
      <div className="flex w-max animate-ticker gap-12 whitespace-nowrap px-6 text-xs sm:text-sm font-semibold uppercase tracking-wider text-primary-foreground/90">
        {[...slogans, ...slogans, ...slogans].map((s, i) => (
          <span key={i} className="flex items-center gap-3">
            <span className="text-primary">●</span> {s}
          </span>
        ))}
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
  <section className="bg-muted/30 py-10 sm:py-20">
    <div className="container">
      <div className="mb-6 text-center sm:mb-12">
        <h2 className="mb-3 font-heading text-3xl font-bold text-foreground md:text-4xl">Futebol Organizado</h2>
        <p className="mx-auto max-w-xl text-muted-foreground">Tudo o que precisa para gerir campeonatos de bairro com profissionalismo.</p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:gap-6 lg:grid-cols-3">
        {features.map((f, i) => (
          <div key={f.title} className="stat-card group cursor-default p-3 sm:p-6">
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:mb-4 sm:h-12 sm:w-12 sm:rounded-xl">
              <f.icon className="h-4 w-4 sm:h-6 sm:w-6" />
            </div>
            <h3 className="mb-1 font-heading text-sm font-semibold text-foreground sm:mb-2 sm:text-lg">{f.title}</h3>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const LiveMatchesSection = () => {
  const { data: jogos = [] } = useJogos();
  const { role } = useAuth();
  const canManage = role === "superadmin" || role === "admin_campeonato";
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
    <section className="py-10 sm:py-20">
      <div className="container">
        <div className="mb-6 text-center sm:mb-12">
          <h2 className="mb-3 font-heading text-3xl font-bold text-foreground md:text-4xl">Resultados Recentes</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pending.map((m: any) => (
             <div key={m.id} className="stat-card border-2 border-dashed border-primary/30 p-3 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <CampBadge m={m} />
                <span className="text-xs font-medium text-muted-foreground">Jornada {m.jornada}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 break-words text-right text-xs font-semibold text-foreground sm:text-sm">{m.equipa_casa?.nome}</span>
                <span className="shrink-0 font-heading text-lg text-muted-foreground">vs</span>
                <span className="min-w-0 flex-1 break-words text-xs font-semibold text-foreground sm:text-sm">{m.equipa_fora?.nome}</span>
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
            <div key={m.id} className="stat-card p-3 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <CampBadge m={m} />
                <span className="text-xs font-medium text-muted-foreground">Jornada {m.jornada}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 break-words text-right text-xs font-semibold text-foreground sm:text-sm">{m.equipa_casa?.nome}</span>
                <span className="shrink-0 font-heading text-xl font-bold tabular-nums text-foreground sm:text-2xl">{m.resultado_casa} - {m.resultado_fora}</span>
                <span className="min-w-0 flex-1 break-words text-xs font-semibold text-foreground sm:text-sm">{m.equipa_fora?.nome}</span>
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
    <section className="bg-muted/30 py-10 sm:py-20">
      <div className="container">
        <div className="mb-6 text-center sm:mb-12">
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

const ChampionsSection = () => {
  const { data: campeonatos = [] } = useCampeonatos();
  const { data: jogos = [] } = useJogos();
  const { data: classificacao = [] } = useClassificacao();

  const campeoes = useMemo(
    () =>
      (campeonatos as any[])
        .map((c) => {
          const info = determinarCampeao(c.id, jogos as any[], classificacao as any[]);
          return info ? { info, camp: c } : null;
        })
        .filter(Boolean)
        .slice(0, 3) as { info: any; camp: any }[],
    [campeonatos, jogos, classificacao]
  );

  if (campeoes.length === 0) return null;

  return (
    <section className="py-16">
      <div className="container">
        <div className="mb-8 text-center">
          <h2 className="font-heading text-3xl font-bold text-foreground md:text-4xl">Galeria de Campeões</h2>
          <p className="mt-2 text-muted-foreground">Os reis do bairro, eternizados aqui.</p>
        </div>
        <div className="space-y-4">
          {campeoes.map(({ info, camp }) => (
            <CampeaoDestaque key={camp.id} campeao={info} campeonatoNome={camp.nome} epoca={camp.epoca} />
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
    <ChampionsSection />
    <ActiveChampionships />
    <Footer />
  </div>
);

export default Index;
