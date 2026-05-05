import { useParams, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { mockChampionships, mockTeams, mockMatches, mockPlayers } from "@/data/mockData";
import { Trophy, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const ChampionshipDetail = () => {
  const { id } = useParams();
  const championship = mockChampionships.find(c => c.id === id);
  const teams = mockTeams.filter(t => t.campeonatoId === id).sort((a, b) => {
    if (b.pontos !== a.pontos) return b.pontos - a.pontos;
    if (b.saldoGolos !== a.saldoGolos) return b.saldoGolos - a.saldoGolos;
    return b.golosMarcados - a.golosMarcados;
  });
  const matches = mockMatches.filter(m => m.campeonatoId === id);
  const players = mockPlayers.filter(p => teams.some(t => t.id === p.equipaId)).sort((a, b) => b.golosMarcados - a.golosMarcados);

  if (!championship) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="container py-20 text-center">
          <h1 className="font-heading text-3xl text-foreground">Campeonato não encontrado</h1>
          <Link to="/campeonatos"><Button variant="outline" className="mt-4">Voltar</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="py-8" style={{ background: `linear-gradient(135deg, ${championship.corPrimaria}ee, ${championship.corPrimaria}88)` }}>
        <div className="container">
          <Link to="/campeonatos" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary-foreground/70 hover:text-primary-foreground">
            <ArrowLeft className="h-4 w-4" /> Campeonatos
          </Link>
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-foreground/20 backdrop-blur-sm">
              <Trophy className="h-8 w-8 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-heading text-3xl font-bold text-primary-foreground md:text-4xl">
                {championship.name}
              </h1>
              <p className="text-primary-foreground/70">{championship.bairro} • {championship.epoca}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container py-8">
        <Tabs defaultValue="classificacao">
          <TabsList className="mb-6 w-full justify-start">
            <TabsTrigger value="classificacao">Classificação</TabsTrigger>
            <TabsTrigger value="jogos">Jogos</TabsTrigger>
            <TabsTrigger value="artilheiros">Artilheiros</TabsTrigger>
          </TabsList>

          <TabsContent value="classificacao">
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-4 py-3 text-left font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">#</th>
                    <th className="px-4 py-3 text-left font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">Equipa</th>
                    <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">J</th>
                    <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">V</th>
                    <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">E</th>
                    <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">D</th>
                    <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">GM</th>
                    <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">GS</th>
                    <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">SG</th>
                    <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-foreground">PTS</th>
                  </tr>
                </thead>
                <tbody>
                  {teams.map((t, i) => (
                    <tr key={t.id} className={`border-b border-border transition-colors hover:bg-muted/30 ${i < 1 ? "bg-primary/5" : ""}`}>
                      <td className="px-4 py-3">
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? "bg-sport-gold text-sport-dark" : i < 3 ? "bg-primary/10 text-primary" : "text-muted-foreground"}`}>
                          {i + 1}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-foreground">{t.nome}</td>
                      <td className="px-4 py-3 text-center text-muted-foreground">{t.jogos}</td>
                      <td className="px-4 py-3 text-center text-muted-foreground">{t.vitorias}</td>
                      <td className="px-4 py-3 text-center text-muted-foreground">{t.empates}</td>
                      <td className="px-4 py-3 text-center text-muted-foreground">{t.derrotas}</td>
                      <td className="px-4 py-3 text-center text-muted-foreground">{t.golosMarcados}</td>
                      <td className="px-4 py-3 text-center text-muted-foreground">{t.golosSofridos}</td>
                      <td className="px-4 py-3 text-center text-muted-foreground">{t.saldoGolos > 0 ? `+${t.saldoGolos}` : t.saldoGolos}</td>
                      <td className="px-4 py-3 text-center font-heading text-lg font-bold text-foreground">{t.pontos}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="jogos">
            <div className="space-y-3">
              {matches.map((m) => (
                <div key={m.id} className="stat-card flex items-center justify-between">
                  <div className="flex-1 text-right">
                    <span className="text-sm font-semibold text-foreground">{m.equipaCasaNome}</span>
                  </div>
                  <div className="mx-6 text-center">
                    {m.status === "finalizado" ? (
                      <span className="font-heading text-2xl font-bold text-foreground">
                        {m.resultadoCasa} - {m.resultadoFora}
                      </span>
                    ) : (
                      <span className="rounded-lg bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                        {m.data}
                      </span>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">Jornada {m.jornada}</p>
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-semibold text-foreground">{m.equipaForaNome}</span>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="artilheiros">
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-4 py-3 text-left font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">#</th>
                    <th className="px-4 py-3 text-left font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">Jogador</th>
                    <th className="px-4 py-3 text-left font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">Equipa</th>
                    <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pos</th>
                    <th className="px-4 py-3 text-center font-heading text-xs font-semibold uppercase tracking-wider text-foreground">Golos</th>
                  </tr>
                </thead>
                <tbody>
                  {players.map((p, i) => (
                    <tr key={p.id} className="border-b border-border transition-colors hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? "bg-sport-gold text-sport-dark" : "text-muted-foreground"}`}>
                          {i + 1}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-foreground">{p.nome} <span className="text-muted-foreground">#{p.numero}</span></td>
                      <td className="px-4 py-3 text-muted-foreground">{p.equipaNome}</td>
                      <td className="px-4 py-3 text-center text-muted-foreground">{p.posicao}</td>
                      <td className="px-4 py-3 text-center font-heading text-lg font-bold text-foreground">{p.golosMarcados}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      <Footer />
    </div>
  );
};

export default ChampionshipDetail;
