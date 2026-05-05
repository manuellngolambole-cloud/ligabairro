import { useParams, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonato, useEquipas, useJogos, useJogadores, useClassificacao } from "@/hooks/useDatabase";
import { useAuth } from "@/contexts/AuthContext";
import { EquipaDialog, EditEquipaButton, DeleteEquipaButton } from "@/components/EquipaForm";
import { JogadorDialog, EditJogadorButton, DeleteJogadorButton } from "@/components/JogadorForm";
import { Trophy, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const ChampionshipDetail = () => {
  const { id } = useParams();
  const { data: championship, isLoading: loadingChamp } = useCampeonato(id);
  const { data: equipas = [] } = useEquipas(id);
  const { data: jogos = [] } = useJogos(id);
  const { data: jogadores = [] } = useJogadores();
  const { data: classificacao = [] } = useClassificacao(id);
  const { role } = useAuth();
  const canManage = role === "admin" || role === "delegado";

  const campEquipaIds = equipas.map(e => e.id);
  const campJogadores = jogadores.filter((j: any) => campEquipaIds.includes(j.equipa_id));

  if (loadingChamp) {
    return <div className="min-h-screen"><Navbar /><div className="container py-20 text-center text-muted-foreground">A carregar...</div></div>;
  }

  if (!championship) {
    return (
      <div className="min-h-screen"><Navbar />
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
      <div className="py-8" style={{ background: `linear-gradient(135deg, ${championship.cor_primaria}ee, ${championship.cor_primaria}88)` }}>
        <div className="container">
          <Link to="/campeonatos" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary-foreground/70 hover:text-primary-foreground">
            <ArrowLeft className="h-4 w-4" /> Campeonatos
          </Link>
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-foreground/20 backdrop-blur-sm">
              <Trophy className="h-8 w-8 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-heading text-3xl font-bold text-primary-foreground md:text-4xl">{championship.nome}</h1>
              <p className="text-primary-foreground/70">{championship.bairro} • {championship.epoca}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container py-8">
        <Tabs defaultValue="classificacao">
          <TabsList className="mb-6 w-full justify-start">
            <TabsTrigger value="classificacao">Classificação</TabsTrigger>
            <TabsTrigger value="jogos">Jogos ({jogos.length})</TabsTrigger>
            <TabsTrigger value="equipas">Equipas ({equipas.length})</TabsTrigger>
            <TabsTrigger value="jogadores">Jogadores ({campJogadores.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="classificacao">
            {classificacao.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Nenhuma equipa registada ainda.</p>
            ) : (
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
                    {classificacao.map((t: any, i: number) => (
                      <tr key={t.equipa_id} className={`border-b border-border transition-colors hover:bg-muted/30 ${i < 1 ? "bg-primary/5" : ""}`}>
                        <td className="px-4 py-3">
                          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? "bg-sport-gold text-sport-dark" : i < 3 ? "bg-primary/10 text-primary" : "text-muted-foreground"}`}>{i + 1}</span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-foreground">{t.nome}</td>
                        <td className="px-4 py-3 text-center text-muted-foreground">{t.jogos}</td>
                        <td className="px-4 py-3 text-center text-muted-foreground">{t.vitorias}</td>
                        <td className="px-4 py-3 text-center text-muted-foreground">{t.empates}</td>
                        <td className="px-4 py-3 text-center text-muted-foreground">{t.derrotas}</td>
                        <td className="px-4 py-3 text-center text-muted-foreground">{t.golos_marcados}</td>
                        <td className="px-4 py-3 text-center text-muted-foreground">{t.golos_sofridos}</td>
                        <td className="px-4 py-3 text-center text-muted-foreground">{t.saldo_golos > 0 ? `+${t.saldo_golos}` : t.saldo_golos}</td>
                        <td className="px-4 py-3 text-center font-heading text-lg font-bold text-foreground">{t.pontos}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="jogos">
            <div className="space-y-3">
              {jogos.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">Nenhum jogo registado.</p>
              ) : (
                jogos.map((m: any) => (
                  <div key={m.id} className="stat-card flex items-center justify-between">
                    <div className="flex-1 text-right">
                      <span className="text-sm font-semibold text-foreground">{m.equipa_casa?.nome}</span>
                    </div>
                    <div className="mx-6 text-center">
                      {m.status === "finalizado" ? (
                        <span className="font-heading text-2xl font-bold text-foreground">{m.resultado_casa} - {m.resultado_fora}</span>
                      ) : (
                        <span className="rounded-lg bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">{m.data}</span>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground">Jornada {m.jornada}</p>
                    </div>
                    <div className="flex-1">
                      <span className="text-sm font-semibold text-foreground">{m.equipa_fora?.nome}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="equipas">
            {canManage && <div className="mb-4"><EquipaDialog campeonatoId={id!} /></div>}
            {equipas.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Nenhuma equipa registada.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {equipas.map((e) => (
                  <div key={e.id} className="stat-card flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-foreground">{e.nome}</h4>
                      <p className="text-sm text-muted-foreground">{e.bairro}</p>
                    </div>
                    {canManage && (
                      <div className="flex gap-1">
                        <EditEquipaButton equipa={e} campeonatoId={id!} />
                        <DeleteEquipaButton id={e.id} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="jogadores">
            {canManage && equipas.length > 0 && <div className="mb-4"><JogadorDialog equipas={equipas} /></div>}
            {campJogadores.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Nenhum jogador registado.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">#</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Nome</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Equipa</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground">Posição</th>
                      {canManage && <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Ações</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {campJogadores.map((j: any) => (
                      <tr key={j.id} className="border-b border-border hover:bg-muted/30">
                        <td className="px-4 py-3 text-muted-foreground">{j.numero}</td>
                        <td className="px-4 py-3 font-medium text-foreground">{j.nome}</td>
                        <td className="px-4 py-3 text-muted-foreground">{j.equipas?.nome}</td>
                        <td className="px-4 py-3 text-center text-muted-foreground">{j.posicao}</td>
                        {canManage && (
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-1">
                              <EditJogadorButton jogador={j} equipas={equipas} />
                              <DeleteJogadorButton id={j.id} />
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
      <Footer />
    </div>
  );
};

export default ChampionshipDetail;
