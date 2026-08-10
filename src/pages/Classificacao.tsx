import { useParams, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonatos, useClassificacao, useEquipas } from "@/hooks/useDatabase";
import { useGrupos } from "@/hooks/useGrupos";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMemo, useState } from "react";

const StandingsTable = ({ rows, title }: { rows: any[]; title?: string }) => (
  <div className="overflow-x-auto rounded-xl border border-border card-shadow">
    {title && (
      <div className="border-b border-border bg-muted/40 px-4 py-2 font-heading text-sm font-bold uppercase tracking-wider text-foreground">
        {title}
      </div>
    )}
    <table className="w-full min-w-[640px] text-sm">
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
        {rows.map((t: any, i: number) => (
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
);

const Classificacao = () => {
  const { campeonatoAtivo } = useCampeonatoAtivo();
  const { data: campeonatos = [] } = useCampeonatos();
  const activeCamps = campeonatos.filter(c => c.estado === "ativo");
  const [selectedId, setSelectedId] = useState<string>("");
  const campId = campeonatoAtivo?.id || selectedId || activeCamps[0]?.id;
  const { data: classificacao = [], isLoading } = useClassificacao(campId);
  const { data: equipas = [] } = useEquipas(campId);
  const { data: grupos = [] } = useGrupos(campId);
  const selected: any = campeonatoAtivo || campeonatos.find(c => c.id === campId);

  const tipo = selected?.tipo_competicao || "liga_corrida";
  const isGrupos = tipo === "grupos_eliminatorias";
  const semClassificacao = tipo === "eliminatoria_direta";

  const grouped = useMemo(() => {
    if (!isGrupos) return null;
    const equipaGrupo: Record<string, string | null> = {};
    equipas.forEach((e: any) => { equipaGrupo[e.id] = e.grupo_id ?? null; });
    const byGroup: Record<string, any[]> = {};
    classificacao.forEach((t: any) => {
      const g = (t.grupo_id ?? equipaGrupo[t.equipa_id]) ?? "__sem_grupo__";
      (byGroup[g] ||= []).push(t);
    });
    return byGroup;
  }, [isGrupos, equipas, classificacao]);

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
        {semClassificacao ? (
          <div className="rounded-xl border border-border p-8 text-center">
            <p className="font-heading text-lg font-bold text-foreground">Competição por eliminatórias</p>
            <p className="mt-2 text-muted-foreground">Este campeonato não tem tabela classificativa.</p>
            <Link to={campId ? `/liga/${campId}/eliminatorias` : "/eliminatorias"} className="mt-4 inline-block text-primary underline">
              Ver Eliminatórias
            </Link>
          </div>
        ) : isLoading ? (
          <p className="text-center text-muted-foreground">A carregar...</p>
        ) : classificacao.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">Sem dados de classificação.</p>
        ) : isGrupos && grouped ? (
          <div className="space-y-8">
            {grupos.map((g: any) => {
              const rows = grouped[g.id] || [];
              if (rows.length === 0) return null;
              return <StandingsTable key={g.id} rows={rows} title={`Grupo ${g.nome}`} />;
            })}
            {grouped["__sem_grupo__"] && grouped["__sem_grupo__"].length > 0 && (
              <StandingsTable rows={grouped["__sem_grupo__"]} title="Sem grupo" />
            )}
          </div>
        ) : (
          <StandingsTable rows={classificacao} />
        )}
      </div>
      <Footer />
    </div>
  );
};

export default Classificacao;
