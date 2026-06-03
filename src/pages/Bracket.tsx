import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonato, useJogos } from "@/hooks/useDatabase";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";
import { Trophy } from "lucide-react";
import { formatDate } from "@/lib/formatDate";
import JogoDetalhesDialog from "@/components/JogoDetalhesDialog";

const FASES_ORDEM = ["dezasseis", "oitavas", "quartos", "meias", "final"];
const FASE_LABEL: Record<string, string> = {
  dezasseis: "16-avos",
  oitavas: "Oitavas de Final",
  quartos: "Quartos de Final",
  meias: "Meias-Finais",
  final: "Final",
  grupos: "Fase de Grupos",
};

const Bracket = () => {
  const { id } = useParams();
  const { campeonatoAtivo } = useCampeonatoAtivo();
  const campId = id || campeonatoAtivo?.id;
  const { data: campeonato } = useCampeonato(campId);
  const { data: jogos = [] } = useJogos(campId);
  const [detalhes, setDetalhes] = useState<any>(null);

  const fases = useMemo(() => {
    const map = new Map<string, any[]>();
    jogos.forEach((j: any) => {
      if (!j.fase_jogo || j.fase_jogo === "grupos") return;
      const arr = map.get(j.fase_jogo) || [];
      arr.push(j);
      map.set(j.fase_jogo, arr);
    });
    const ordered = Array.from(map.entries()).sort(
      (a, b) => FASES_ORDEM.indexOf(a[0]) - FASES_ORDEM.indexOf(b[0])
    );
    return ordered.map(([fase, list]) => [
      fase,
      list.sort((a: any, b: any) => (a.bracket_slot ?? 0) - (b.bracket_slot ?? 0)),
    ]) as [string, any[]][];
  }, [jogos]);

  const cor = (campeonato as any)?.cor_primaria || "hsl(var(--primary))";

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="py-8" style={{ background: `linear-gradient(135deg, ${cor}ee, ${cor}88)` }}>
        <div className="container flex items-center gap-3">
          <Trophy className="h-8 w-8 text-primary-foreground" />
          <div>
            <h1 className="font-heading text-3xl font-bold text-primary-foreground">Bracket Eliminatória</h1>
            <p className="text-primary-foreground/70">{campeonato?.nome}</p>
          </div>
        </div>
      </div>

      <div className="container py-8">
        {fases.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">
            Ainda não há jogos eliminatórios. Gere o calendário para começar.
          </p>
        ) : (
          <div className="overflow-x-auto pb-4">
            <div className="flex gap-6 min-w-max">
              {fases.map(([fase, list]) => (
                <div key={fase} className="flex flex-col gap-4 min-w-[260px]">
                  <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-muted-foreground text-center">
                    {FASE_LABEL[fase] ?? fase}
                  </h3>
                  <div className="flex flex-1 flex-col justify-around gap-3">
                    {list.map((j: any) => {
                      const finalizado = j.status === "finalizado";
                      const casaWin = finalizado && j.resultado_casa > j.resultado_fora;
                      const foraWin = finalizado && j.resultado_fora > j.resultado_casa;
                      return (
                        <button
                          key={j.id}
                          onClick={() => setDetalhes(j)}
                          className="rounded-xl border border-border bg-card p-3 text-left transition hover:border-primary hover:shadow-md"
                        >
                          <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wide text-muted-foreground">
                            <span>#{j.bracket_slot ?? "-"}</span>
                            <span>{formatDate(j.data)}</span>
                          </div>
                          <div className={`flex items-center justify-between text-sm ${casaWin ? "font-bold text-foreground" : "text-foreground/80"}`}>
                            <span className="truncate">{j.equipa_casa?.nome ?? "—"}</span>
                            <span>{finalizado ? j.resultado_casa : ""}</span>
                          </div>
                          <div className={`flex items-center justify-between text-sm ${foraWin ? "font-bold text-foreground" : "text-foreground/80"}`}>
                            <span className="truncate">{j.equipa_fora?.nome ?? "—"}</span>
                            <span>{finalizado ? j.resultado_fora : ""}</span>
                          </div>
                          {(j.penaltis_casa != null || j.penaltis_fora != null) && (
                            <p className="mt-1 text-[10px] text-muted-foreground">
                              Pénaltis: {j.penaltis_casa ?? 0} - {j.penaltis_fora ?? 0}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <JogoDetalhesDialog jogo={detalhes} onClose={() => setDetalhes(null)} />
      <Footer />
    </div>
  );
};

export default Bracket;
