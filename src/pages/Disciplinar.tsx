import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";
import { useCartoesByCampeonato, useSuspensoes } from "@/hooks/useResultados";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShieldAlert, Ban } from "lucide-react";
import { Link } from "react-router-dom";
import JogadorDetalhesDialog from "@/components/JogadorDetalhesDialog";

const Disciplinar = () => {
  const [jogadorSel, setJogadorSel] = useState<string | null>(null);
  const { campeonatoAtivo } = useCampeonatoAtivo();
  const { data: cartoes = [] } = useCartoesByCampeonato(campeonatoAtivo?.id);
  const { data: suspensoes = [] } = useSuspensoes(campeonatoAtivo?.id);

  if (!campeonatoAtivo) {
    return (
      <div className="min-h-screen"><Navbar />
        <div className="container py-20 text-center">
          <p className="text-muted-foreground">Selecione um campeonato.</p>
          <Link to="/campeonatos" className="mt-4 inline-block text-primary hover:underline">Ver campeonatos</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const ativas = suspensoes.filter((s: any) => s.ativa && s.jogos_cumpridos < s.jogos_suspensao);

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="hero-gradient py-10">
        <div className="container">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-8 w-8 text-primary-foreground" />
            <h1 className="font-heading text-3xl font-bold text-primary-foreground">Disciplinar</h1>
          </div>
          <p className="mt-1 text-primary-foreground/70">{campeonatoAtivo.nome}</p>
        </div>
      </div>

      <div className="container py-8">
        <Tabs defaultValue="cartoes">
          <TabsList className="mb-6 w-full">
            <TabsTrigger value="cartoes">Cartões ({cartoes.length})</TabsTrigger>
            <TabsTrigger value="suspensoes">Suspensões ativas ({ativas.length})</TabsTrigger>
            <TabsTrigger value="historico">Histórico</TabsTrigger>
          </TabsList>

          <TabsContent value="cartoes">
            {cartoes.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Sem cartões registados.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[640px] text-sm">
                  <thead><tr className="border-b border-border bg-muted/50">
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">Tipo</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">Jogador</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">Equipa</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">Jornada</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">Min</th>
                  </tr></thead>
                  <tbody>
                    {cartoes.map((c: any) => (
                      <tr key={c.id} onClick={() => c.jogador_id && setJogadorSel(c.jogador_id)} className="cursor-pointer border-b border-border hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={c.tipo === "vermelho" ? "border-destructive text-destructive" : "border-yellow-500 text-yellow-700 dark:text-yellow-500"}>
                            <span className={`mr-1 inline-block h-3 w-2 rounded-sm ${c.tipo === "vermelho" ? "bg-destructive" : "bg-yellow-500"}`} />
                            {c.tipo}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground hover:underline">{c.jogadores?.nome}</td>
                        <td className="px-4 py-3 text-muted-foreground">{c.equipas?.nome}</td>
                        <td className="px-4 py-3 text-muted-foreground">{c.jogos?.jornada}</td>
                        <td className="px-4 py-3 text-muted-foreground">{c.minuto ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="suspensoes">
            {ativas.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Sem suspensões ativas.</p>
            ) : (
              <div className="space-y-3">
                {ativas.map((s: any) => (
                  <div key={s.id} onClick={() => s.jogador_id && setJogadorSel(s.jogador_id)} className="stat-card flex cursor-pointer items-start justify-between gap-3 hover:bg-muted/50">
                    <div>
                      <p className="font-semibold text-foreground flex items-center gap-2">
                        <Ban className="h-4 w-4 text-destructive" /> {s.jogadores?.nome}
                      </p>
                      <p className="text-xs text-muted-foreground">{s.jogadores?.equipas?.nome} • {s.motivo}</p>
                    </div>
                    <Badge variant="destructive">{s.jogos_cumpridos}/{s.jogos_suspensao} jogos</Badge>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="historico">
            {suspensoes.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Sem histórico.</p>
            ) : (
              <div className="space-y-2">
                {suspensoes.map((s: any) => (
                  <div key={s.id} onClick={() => s.jogador_id && setJogadorSel(s.jogador_id)} className="cursor-pointer rounded-lg border border-border bg-card p-3 text-sm hover:bg-muted/50">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground hover:underline">{s.jogadores?.nome}</span>
                      <Badge variant={s.ativa ? "destructive" : "outline"}>{s.ativa ? "Ativa" : "Cumprida"}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{s.motivo} • {s.jogos_cumpridos}/{s.jogos_suspensao}</p>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
      <JogadorDetalhesDialog jogadorId={jogadorSel} onClose={() => setJogadorSel(null)} />
      <Footer />
    </div>
  );
};

export default Disciplinar;
