import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { mockTeams } from "@/data/mockData";

const Classificacao = () => {
  const teams = [...mockTeams].sort((a, b) => {
    if (b.pontos !== a.pontos) return b.pontos - a.pontos;
    if (b.saldoGolos !== a.saldoGolos) return b.saldoGolos - a.saldoGolos;
    return b.golosMarcados - a.golosMarcados;
  });

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="hero-gradient py-16">
        <div className="container">
          <h1 className="font-heading text-4xl font-bold text-primary-foreground md:text-5xl">
            Classificação
          </h1>
          <p className="mt-2 text-primary-foreground/70">Liga Sambizanga 2025</p>
        </div>
      </div>
      <div className="container py-12">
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
              {teams.map((t, i) => (
                <tr key={t.id} className={`border-b border-border transition-colors hover:bg-muted/30 ${i === 0 ? "bg-primary/5" : ""}`}>
                  <td className="px-4 py-3">
                    <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? "bg-sport-gold text-sport-dark" : i < 3 ? "bg-primary/10 text-primary" : "text-muted-foreground"}`}>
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
                  <td className="px-4 py-3 text-center font-heading text-xl font-bold text-foreground">{t.pontos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Classificacao;
