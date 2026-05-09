import { useParams, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonatos, useClassificacao } from "@/hooks/useDatabase";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";

const Classificacao = () => {
  const { campeonatoAtivo } = useCampeonatoAtivo();
  const { data: campeonatos = [] } = useCampeonatos();
  const activeCamps = campeonatos.filter(c => c.estado === "ativo");
  const [selectedId, setSelectedId] = useState<string>("");
  const campId = campeonatoAtivo?.id || selectedId || activeCamps[0]?.id;
  const { data: classificacao = [], isLoading } = useClassificacao(campId);
  const selected = campeonatoAtivo || campeonatos.find(c => c.id === campId);

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="hero-gradient py-16">
        <div className="container">
          <h1 className="font-heading text-4xl font-bold text-primary-foreground md:text-5xl">Classificação</h1>
          <p className="mt-2 text-primary-foreground/70">{selected?.nome || "Selecione um campeonato"}</p>
        </div>
      </div>
      <div className="container py-8">
        {!campeonatoAtivo && activeCamps.length > 1 && (
          <div className="mb-6 max-w-xs">
            <Select value={campId} onValueChange={setSelectedId}>
              <SelectTrigger><SelectValue placeholder="Escolher campeonato" /></SelectTrigger>
              <SelectContent>
                {activeCamps.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
        {isLoading ? (
          <p className="text-center text-muted-foreground">A carregar...</p>
        ) : classificacao.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">Sem dados de classificação.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border card-shadow">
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
                  <tr key={t.equipa_id} className={`border-b border-border transition-colors hover:bg-muted/30 ${i === 0 ? "bg-primary/5" : ""}`}>
                    <td className="px-4 py-3">
                      <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? "bg-sport-gold text-sport-dark" : i < 3 ? "bg-primary/10 text-primary" : "text-muted-foreground"}`}>{i + 1}</span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-foreground">{t.nome}</td>
                    <td className="px-4 py-3 text-center text-muted-foreground">{t.jogos}</td>
                    <td className="px-4 py-3 text-center text-muted-foreground">{t.vitorias}</td>
                    <td className="px-4 py-3 text-center text-muted-foreground">{t.empates}</td>
                    <td className="px-4 py-3 text-center text-muted-foreground">{t.derrotas}</td>
                    <td className="px-4 py-3 text-center text-muted-foreground">{t.golos_marcados}</td>
                    <td className="px-4 py-3 text-center text-muted-foreground">{t.golos_sofridos}</td>
                    <td className="px-4 py-3 text-center text-muted-foreground">{t.saldo_golos > 0 ? `+${t.saldo_golos}` : t.saldo_golos}</td>
                    <td className="px-4 py-3 text-center font-heading text-xl font-bold text-foreground">{t.pontos}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default Classificacao;
