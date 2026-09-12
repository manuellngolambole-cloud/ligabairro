import { useParams, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonatos, useClassificacao, useEquipas } from "@/hooks/useDatabase";
import { useGrupos } from "@/hooks/useGrupos";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMemo, useState } from "react";

const TeamLogo = ({ url, nome }: { url?: string | null; nome: string }) => (
  url ? (
    <img src={url} alt={nome} loading="lazy" className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-border sm:h-7 sm:w-7" />
  ) : (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-heading text-[10px] font-bold text-primary ring-1 ring-border sm:h-7 sm:w-7 sm:text-xs">
      {nome?.slice(0, 2).toUpperCase()}
    </span>
  )
);

const StandingsTable = ({ rows, title, logos }: { rows: any[]; title?: string; logos?: Record<string, string | null> }) => (
  <div className="rounded-xl border border-border card-shadow overflow-hidden">
    {title && (
      <div className="border-b border-border bg-muted/40 px-3 py-2 font-heading text-sm font-bold uppercase tracking-wider text-foreground">
        {title}
      </div>
    )}
    <div className="overflow-x-auto no-scrollbar">
      <table className="w-full text-[11px] sm:text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            <th className="sticky left-0 z-10 bg-muted px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-3 sm:text-xs">#</th>
            <th className="sticky left-[1.9rem] z-10 bg-muted px-1.5 py-2 text-left font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:left-[2.6rem] sm:px-3 sm:text-xs">Equipa</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-foreground sm:px-2.5 sm:text-xs">Pts</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:text-xs">J</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:text-xs">V</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:text-xs">E</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:text-xs">D</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:text-xs">GM</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:text-xs">GS</th>
            <th className="px-1.5 py-2 pr-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:pr-3 sm:text-xs">GD</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t: any, i: number) => (
            <tr key={t.equipa_id} className={`border-b border-border transition-colors hover:bg-muted/30 ${i === 0 ? "bg-primary/5" : "bg-card"}`}>
              <td className={`sticky left-0 z-10 px-1.5 py-1.5 text-center sm:px-3 sm:py-2.5 ${i === 0 ? "bg-primary/5" : "bg-card"}`}>
                <span className={`mx-auto flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold sm:h-6 sm:w-6 sm:text-xs ${i === 0 ? "bg-sport-gold text-sport-dark" : i < 3 ? "bg-primary/10 text-primary" : "text-muted-foreground"}`}>{i + 1}</span>
              </td>
              <td className={`sticky left-[1.9rem] z-10 px-1.5 py-1.5 sm:left-[2.6rem] sm:px-3 sm:py-2.5 ${i === 0 ? "bg-primary/5" : "bg-card"}`}>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <TeamLogo url={logos?.[t.equipa_id]} nome={t.nome} />
                  <span className="max-w-[7.5rem] truncate font-semibold text-foreground sm:max-w-none">{t.nome}</span>
                </div>
              </td>
              <td className="px-1.5 py-1.5 text-center font-heading text-sm font-bold text-foreground sm:px-2.5 sm:py-2.5 sm:text-lg">{t.pontos}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums text-muted-foreground sm:px-2.5 sm:py-2.5">{t.jogos}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums text-muted-foreground sm:px-2.5 sm:py-2.5">{t.vitorias}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums text-muted-foreground sm:px-2.5 sm:py-2.5">{t.empates}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums text-muted-foreground sm:px-2.5 sm:py-2.5">{t.derrotas}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums text-muted-foreground sm:px-2.5 sm:py-2.5">{t.golos_marcados}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums text-muted-foreground sm:px-2.5 sm:py-2.5">{t.golos_sofridos}</td>
              <td className="px-1.5 py-1.5 pr-2 text-center tabular-nums font-medium text-foreground sm:px-2.5 sm:pr-3 sm:py-2.5">{t.saldo_golos > 0 ? `+${t.saldo_golos}` : t.saldo_golos}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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

  const logos = useMemo(() => {
    const map: Record<string, string | null> = {};
    equipas.forEach((e: any) => { map[e.id] = e.logotipo_url ?? null; });
    return map;
  }, [equipas]);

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
              return <StandingsTable key={g.id} rows={rows} title={`Grupo ${g.nome}`} logos={logos} />;
            })}
            {grouped["__sem_grupo__"] && grouped["__sem_grupo__"].length > 0 && (
              <StandingsTable rows={grouped["__sem_grupo__"]} title="Sem grupo" logos={logos} />
            )}
          </div>
        ) : (
          <StandingsTable rows={classificacao} logos={logos} />
        )}
      </div>
      <Footer />
    </div>
  );
};

export default Classificacao;
