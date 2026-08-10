import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";
import { useArtilharia } from "@/hooks/useResultados";
import { Goal, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import JogadorDetalhesDialog from "@/components/JogadorDetalhesDialog";

const Artilharia = () => {
  const { campeonatoAtivo } = useCampeonatoAtivo();
  const { data = [], isLoading } = useArtilharia(campeonatoAtivo?.id);
  const [jogadorSel, setJogadorSel] = useState<string | null>(null);

  if (!campeonatoAtivo) {
    return (
      <div className="min-h-screen"><Navbar />
        <div className="container py-20 text-center">
          <p className="text-muted-foreground">Selecione um campeonato para ver a artilharia.</p>
          <Link to="/campeonatos" className="mt-4 inline-block text-primary hover:underline">Ver campeonatos</Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="hero-gradient py-10">
        <div className="container">
          <div className="flex items-center gap-3">
            <Goal className="h-8 w-8 text-primary-foreground" />
            <h1 className="font-heading text-3xl font-bold text-primary-foreground">Artilharia</h1>
          </div>
          <p className="mt-1 text-primary-foreground/70">{campeonatoAtivo.nome}</p>
        </div>
      </div>

      <div className="container py-8">
        {isLoading ? (
          <p className="text-center text-muted-foreground">A carregar...</p>
        ) : data.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">Ainda não há golos registados neste campeonato.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">#</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">Jogador</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">Equipa</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-foreground">Golos</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row: any, i: number) => (
                  <tr
                    key={row.jogador_id}
                    onClick={() => setJogadorSel(row.jogador_id)}
                    className={`cursor-pointer border-b border-border transition-colors hover:bg-muted/50 ${i === 0 ? "bg-primary/5" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? "bg-sport-gold text-sport-dark" : "text-muted-foreground"}`}>
                        {i === 0 ? <Trophy className="h-3 w-3" /> : i + 1}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-foreground hover:underline">#{row.numero} {row.jogador_nome}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.equipa_nome}</td>
                    <td className="px-4 py-3 text-center font-heading text-lg font-bold text-foreground">{row.golos}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <JogadorDetalhesDialog jogadorId={jogadorSel} onClose={() => setJogadorSel(null)} />
      <Footer />
    </div>
  );
};

export default Artilharia;
