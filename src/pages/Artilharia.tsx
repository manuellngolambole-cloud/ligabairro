import { formatNumero } from "@/utils/formatNumero";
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
      <div className="hero-gradient py-7 sm:py-10">
        <div className="container">
          <div className="flex items-center gap-3">
            <Goal className="h-8 w-8 text-primary-foreground" />
            <h1 className="font-heading text-3xl font-bold text-primary-foreground">Artilharia</h1>
          </div>
          <p className="mt-1 text-primary-foreground/70">{campeonatoAtivo.nome}</p>
        </div>
      </div>

      <div className="container py-5 sm:py-8">
        {isLoading ? (
          <p className="text-center text-muted-foreground">A carregar...</p>
        ) : data.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">Ainda não há golos registados neste campeonato.</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <table className="w-full table-fixed text-[11px] sm:text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="w-10 px-2 py-2 text-left text-[10px] font-semibold uppercase text-muted-foreground sm:w-14 sm:px-4 sm:py-3 sm:text-xs">#</th>
                  <th className="px-1 py-2 text-left text-[10px] font-semibold uppercase text-muted-foreground sm:px-4 sm:py-3 sm:text-xs">Jogador</th>
                  <th className="hidden w-[30%] px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground sm:table-cell">Equipa</th>
                  <th className="w-14 px-2 py-2 text-center text-[10px] font-semibold uppercase text-foreground sm:w-20 sm:px-4 sm:py-3 sm:text-xs">Golos</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row: any, i: number) => (
                  <tr
                    key={row.jogador_id}
                    onClick={() => setJogadorSel(row.jogador_id)}
                    className={`cursor-pointer border-b border-border transition-colors hover:bg-muted/50 ${i === 0 ? "bg-primary/5" : ""}`}
                  >
                    <td className="px-2 py-2 sm:px-4 sm:py-3">
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold sm:text-xs ${i === 0 ? "bg-sport-gold text-sport-dark" : "text-muted-foreground"}`}>
                        {i === 0 ? <Trophy className="h-3 w-3" /> : i + 1}
                      </span>
                    </td>
                    <td className="min-w-0 px-1 py-2 sm:px-4 sm:py-3">
                      <span className="block truncate font-semibold text-foreground hover:underline">#{formatNumero(row.numero)} {row.jogador_nome}</span>
                      <span className="block truncate text-[10px] text-muted-foreground sm:hidden">{row.equipa_nome}</span>
                    </td>
                    <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">{row.equipa_nome}</td>
                    <td className="px-2 py-2 text-center font-heading text-base font-bold tabular-nums text-foreground sm:px-4 sm:py-3 sm:text-lg">{row.golos}</td>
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
