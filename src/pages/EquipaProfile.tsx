import { formatNumero } from "@/utils/formatNumero";
import { useParams, Link } from "react-router-dom";
import { useEquipa, useJogadores, useJogos, useClassificacao } from "@/hooks/useDatabase";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Shield, ArrowLeft, MapPin, Calendar, User, Facebook, Instagram, Phone } from "lucide-react";
import { formatDate } from "@/lib/formatDate";
import { useMemo, useState } from "react";
import JogadorDetalhesDialog from "@/components/JogadorDetalhesDialog";

const EquipaProfile = () => {
  const { id: campId, equipaId } = useParams();
  const { data: equipa, isLoading } = useEquipa(equipaId);
  const { data: jogadores = [] } = useJogadores(equipaId);
  const { data: jogos = [] } = useJogos(campId);
  const { data: classificacao = [] } = useClassificacao(campId);
  const [jogadorSel, setJogadorSel] = useState<string | null>(null);

  const stats = useMemo(() => {
    const row = classificacao.find((c: any) => c.equipa_id === equipaId);
    const posicao = classificacao.findIndex((c: any) => c.equipa_id === equipaId) + 1;
    return { ...(row || {}), posicao: posicao || null };
  }, [classificacao, equipaId]);

  const jogosEquipa = jogos.filter((j: any) => j.equipa_casa_id === equipaId || j.equipa_fora_id === equipaId);
  const ultimos = jogosEquipa.filter((j: any) => j.status === "finalizado").slice(-5).reverse();
  const proximos = jogosEquipa.filter((j: any) => j.status === "pendente").slice(0, 5);

  if (isLoading || !equipa) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="container py-20 text-center text-muted-foreground">A carregar equipa...</div>
        <Footer />
      </div>
    );
  }

  const e: any = equipa;
  const cor = e.cor_primaria || e.campeonato?.cor_primaria || "hsl(var(--primary))";

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Header */}
      <header
        className="relative overflow-hidden border-b border-border"
        style={{ background: `linear-gradient(135deg, ${cor}cc, ${e.cor_secundaria || cor}99)` }}
      >
        <div className="container py-6 sm:py-10">
          <Link to={`/campeonatos/${campId}`} className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-primary-foreground/90 hover:text-primary-foreground sm:mb-6 sm:text-sm">
            <ArrowLeft className="h-4 w-4" /> Voltar ao campeonato
          </Link>
          <div className="flex items-start gap-4 sm:items-center sm:gap-6">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-background/95 shadow-lg sm:h-32 sm:w-32 sm:rounded-2xl">
              {e.logotipo_url ? (
                <img src={e.logotipo_url} alt={e.nome} className="h-full w-full rounded-2xl object-cover" />
              ) : (
                <Shield className="h-10 w-10 text-muted-foreground sm:h-16 sm:w-16" />
              )}
            </div>
            <div className="min-w-0 flex-1 text-primary-foreground">
              <h1 className="font-heading text-2xl font-bold sm:text-5xl">{e.nome}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-1 text-xs opacity-90 sm:gap-2 sm:text-base">
                <MapPin className="h-4 w-4" /> {e.bairro}
                {e.municipio && <> · {e.municipio}</>}
                {e.provincia && <> · {e.provincia}</>}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] opacity-95 sm:mt-4 sm:gap-x-6 sm:text-sm">
                {e.presidente && <span><strong>Presidente:</strong> {e.presidente}</span>}
                {e.treinador && <span><strong>Treinador:</strong> {e.treinador}</span>}
                {e.capitao_nome && <span><strong>Capitão:</strong> {e.capitao_nome}</span>}
                {e.ano_fundacao && <span><Calendar className="inline h-3 w-3" /> Fundado em {e.ano_fundacao}</span>}
              </div>
              {(e.facebook_url || e.instagram_url || e.contacto) && (
                <div className="mt-2 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2">
                  {e.contacto && <a href={`tel:${e.contacto}`} className="inline-flex items-center gap-1 rounded-full bg-background/20 px-3 py-1 text-xs hover:bg-background/30"><Phone className="h-3 w-3" /> {e.contacto}</a>}
                  {e.facebook_url && <a target="_blank" rel="noreferrer" href={e.facebook_url} className="inline-flex items-center gap-1 rounded-full bg-background/20 px-3 py-1 text-xs hover:bg-background/30"><Facebook className="h-3 w-3" /> Facebook</a>}
                  {e.instagram_url && <a target="_blank" rel="noreferrer" href={e.instagram_url} className="inline-flex items-center gap-1 rounded-full bg-background/20 px-3 py-1 text-xs hover:bg-background/30"><Instagram className="h-3 w-3" /> Instagram</a>}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container space-y-6 py-5 sm:space-y-8 sm:py-8">
        {/* Estatísticas */}
        <section>
          <h2 className="mb-3 font-heading text-xl font-bold sm:mb-4 sm:text-2xl">Estatísticas</h2>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6 sm:gap-3 lg:grid-cols-9">
            {[
              { label: "Posição", value: stats.posicao ? `${stats.posicao}º` : "—" },
              { label: "Pontos", value: stats.pontos ?? 0 },
              { label: "Jogos", value: stats.jogos ?? 0 },
              { label: "Vitórias", value: stats.vitorias ?? 0 },
              { label: "Empates", value: stats.empates ?? 0 },
              { label: "Derrotas", value: stats.derrotas ?? 0 },
              { label: "Golos +", value: stats.golos_marcados ?? 0 },
              { label: "Golos -", value: stats.golos_sofridos ?? 0 },
              { label: "Saldo", value: stats.saldo_golos ?? 0 },
            ].map(s => (
              <div key={s.label} className="rounded-lg border border-border bg-card p-2 text-center sm:p-3">
                <p className="text-[9px] uppercase text-muted-foreground sm:text-[10px]">{s.label}</p>
                <p className="font-heading text-lg font-bold text-foreground sm:text-xl">{s.value}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Descrição */}
        {e.descricao && (
          <section>
            <h2 className="mb-3 font-heading text-2xl font-bold">Sobre</h2>
            <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">{e.descricao}</p>
            {e.campo && <p className="mt-2 text-sm text-muted-foreground"><strong>Campo:</strong> {e.campo}</p>}
          </section>
        )}

        {/* Plantel */}
        <section>
          <h2 className="mb-3 font-heading text-xl font-bold sm:mb-4 sm:text-2xl">Plantel ({jogadores.length})</h2>
          {jogadores.length === 0 ? (
            <p className="text-muted-foreground text-sm">Sem jogadores registados.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
              {jogadores.map((j: any) => (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => setJogadorSel(j.id)}
                  className="flex items-center gap-2 rounded-lg border border-border bg-card p-2.5 text-left transition-colors hover:bg-muted/50 sm:gap-3 sm:p-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-bold sm:h-12 sm:w-12">
                    {j.foto_url ? <img src={j.foto_url} alt={j.nome} className="h-full w-full rounded-full object-cover" /> : <User className="h-5 w-5 text-muted-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-semibold">
                      #{formatNumero(j.numero)} {j.nome} {j.is_capitao && <span className="ml-1 rounded bg-primary/10 px-1 text-[10px] text-primary">C</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">{j.posicao}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Jogos */}
        <div className="grid gap-6 md:grid-cols-2">
          <section>
            <h2 className="mb-3 font-heading text-xl font-bold">Últimos jogos</h2>
            {ultimos.length === 0 ? <p className="text-sm text-muted-foreground">Sem jogos finalizados.</p> : (
              <div className="space-y-2">
                {ultimos.map((j: any) => (
                  <div key={j.id} className="rounded-lg border border-border bg-card p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{j.equipa_casa?.nome}</span>
                      <span className="font-heading font-bold">{j.resultado_casa} - {j.resultado_fora}</span>
                      <span className="truncate font-medium">{j.equipa_fora?.nome}</span>
                    </div>
                    <p className="mt-1 text-center text-xs text-muted-foreground">{formatDate(j.data)}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section>
            <h2 className="mb-3 font-heading text-xl font-bold">Próximos jogos</h2>
            {proximos.length === 0 ? <p className="text-sm text-muted-foreground">Sem jogos agendados.</p> : (
              <div className="space-y-2">
                {proximos.map((j: any) => (
                  <div key={j.id} className="rounded-lg border border-dashed border-border bg-card p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{j.equipa_casa?.nome}</span>
                      <span className="text-xs text-muted-foreground">vs</span>
                      <span className="truncate font-medium">{j.equipa_fora?.nome}</span>
                    </div>
                    <p className="mt-1 text-center text-xs text-muted-foreground">Jornada {j.jornada} · {formatDate(j.data)}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <JogadorDetalhesDialog jogadorId={jogadorSel} onClose={() => setJogadorSel(null)} />
      <Footer />
    </div>
  );
};

export default EquipaProfile;
