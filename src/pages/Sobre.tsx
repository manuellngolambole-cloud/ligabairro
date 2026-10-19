import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Trophy, Target, Sparkles, Users, Mail, GraduationCap, Building2 } from "lucide-react";
import autorImg from "@/assets/adilson-bravo.png";

const Sobre = () => {
  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Hero */}
      <section className="border-b border-border bg-gradient-to-br from-primary/10 via-background to-background py-16">
        <div className="container">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium uppercase tracking-wider text-primary">
              <Trophy className="h-3.5 w-3.5" /> Liga Bairro
            </span>
            <h1 className="mt-4 font-heading text-4xl font-bold text-foreground md:text-5xl">
              Sobre o Projeto
            </h1>
            <p className="mt-4 text-lg text-muted-foreground">
              Tecnologia ao serviço do futebol de rua angolano — organizar, automatizar
              e profissionalizar os campeonatos de bairro.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-sport-gold/40 bg-sport-gold/10 px-3 py-1 text-xs font-medium text-foreground">
              <span className="inline-block h-2 w-2 rounded-full bg-sport-gold animate-pulse" />
              Plataforma em desenvolvimento — novas funcionalidades a caminho
            </p>
          </div>
        </div>
      </section>

      {/* Sobre o projeto */}
      <section className="container py-16">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="stat-card">
            <Target className="h-8 w-8 text-primary" />
            <h3 className="mt-4 font-heading text-lg font-bold text-foreground">Propósito</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Plataforma digital moderna, responsiva e escalável para gerir campeonatos
              de futebol de rua com estrutura profissional, transparência e automação.
            </p>
          </div>
          <div className="stat-card">
            <Sparkles className="h-8 w-8 text-primary" />
            <h3 className="mt-4 font-heading text-lg font-bold text-foreground">Inovação</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Calendário automático, classificação em tempo real, gestão de equipas,
              jogadores, árbitros e administradores — tudo num só sistema.
            </p>
          </div>
          <div className="stat-card">
            <Users className="h-8 w-8 text-primary" />
            <h3 className="mt-4 font-heading text-lg font-bold text-foreground">Comunidade</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Valorizar o talento dos bairros de todo o país, dar visibilidade aos jogadores
              e profissionalizar a organização desportiva comunitária.
            </p>
          </div>
        </div>

        <div className="mt-12 rounded-2xl border border-border bg-card p-8">
          <h2 className="font-heading text-2xl font-bold text-foreground">A nossa visão</h2>
          <p className="mt-4 text-muted-foreground leading-relaxed">
            A <strong className="text-foreground">LIGA BAIRRO</strong> nasce da observação real
            dos campeonatos de bairro em Angola e da necessidade de aplicar tecnologia
            para resolver problemas comunitários. Mais do que um sistema, é uma
            solução tecnológica para <strong className="text-foreground">organizar, automatizar,
            profissionalizar e valorizar</strong> o futebol de rua.
          </p>
        </div>
      </section>

      {/* Sobre o Autor */}
      <section className="border-t border-border bg-muted/30 py-16">
        <div className="container">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center font-heading text-3xl font-bold text-foreground md:text-4xl">
              Sobre o Autor
            </h2>
            <p className="mt-2 text-center text-muted-foreground">A mente por detrás da Liga Bairro</p>

            <div className="mt-10 grid items-center gap-10 md:grid-cols-[auto_1fr]">
              <div className="mx-auto">
                <div className="relative">
                  <div className="absolute -inset-2 rounded-3xl bg-gradient-to-br from-primary to-sport-gold opacity-40 blur-xl" />
                  <img
                    src={autorImg}
                    alt="Adilson Bravo, fundador da Liga Bairro"
                    className="relative h-72 w-56 rounded-3xl object-cover shadow-2xl md:h-96 md:w-72"
                    loading="lazy"
                  />
                </div>
              </div>

              <div>
                <h3 className="font-heading text-2xl font-bold text-foreground md:text-3xl">
                  Adilson Bravo
                </h3>
                <p className="mt-1 text-primary font-medium">
                  Fundador & Idealizador da Liga Bairro
                </p>

                <p className="mt-5 text-muted-foreground leading-relaxed">
                  Estudante de Engenharia Informática e empreendedor angolano,
                  cofundador da <strong className="text-foreground">Bravaneu Comercial</strong>.
                  Apaixonado por tecnologia, desporto e impacto social, idealizou a
                  Liga Bairro como resposta concreta aos desafios reais da organização
                  do futebol comunitário em Angola.
                </p>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-3">
                    <GraduationCap className="h-5 w-5 shrink-0 text-primary" />
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Formação</p>
                      <p className="text-sm font-semibold text-foreground">Engenharia Informática</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-3">
                    <Building2 className="h-5 w-5 shrink-0 text-primary" />
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Empresa</p>
                      <p className="text-sm font-semibold text-foreground">Bravaneu Comercial</p>
                    </div>
                  </div>
                </div>

                <blockquote className="mt-6 border-l-4 border-primary pl-4 italic text-muted-foreground">
                  "Acredito que a tecnologia, quando aplicada à realidade do nosso bairro,
                  pode transformar paixão em oportunidade."
                </blockquote>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Sobre;
