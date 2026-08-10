import { useState, useMemo, useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonatos, useJogos, useEquipas } from "@/hooks/useDatabase";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";
import { useAuth } from "@/contexts/AuthContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, ChevronLeft, ChevronRight, Eye, Goal } from "lucide-react";
import RegistarResultadoDialog from "@/components/RegistarResultadoDialog";
import JogoDetalhesDialog from "@/components/JogoDetalhesDialog";
import { formatDate, formatMonth } from "@/lib/formatDate";
import { jogosLiga, jogosEliminatoria } from "@/lib/fases";
import { Link } from "react-router-dom";
import { Trophy } from "lucide-react";

const Calendario = () => {
  const { campeonatoAtivo } = useCampeonatoAtivo();
  const { role } = useAuth();
  const canManage = role === "superadmin" || role === "admin_campeonato";
  const { data: campeonatos = [] } = useCampeonatos();
  const [selectedCamp, setSelectedCamp] = useState<string>(campeonatoAtivo?.id ?? "all");
  const [viewMode, setViewMode] = useState<"jornada" | "mes">("jornada");
  const effectiveCamp = campeonatoAtivo?.id ?? (selectedCamp === "all" ? undefined : selectedCamp);
  const { data: jogosTodos = [] } = useJogos(effectiveCamp);
  // O calendário da liga mostra apenas jogos de fase de liga/grupos.
  // Os jogos de mata-mata vivem exclusivamente na página Eliminatórias.
  const allJogos = useMemo(() => jogosLiga(jogosTodos as any[]), [jogosTodos]);
  const temEliminatorias = useMemo(() => jogosEliminatoria(jogosTodos as any[]).length > 0, [jogosTodos]);
  const { data: equipas = [] } = useEquipas(effectiveCamp);
  const [resultadoJogo, setResultadoJogo] = useState<any>(null);
  const [detalhesJogo, setDetalhesJogo] = useState<any>(null);

  const equipaMap = useMemo(() => {
    const m: Record<string, string> = {};
    equipas.forEach((e: any) => { m[e.id] = e.nome; });
    return m;
  }, [equipas]);

  // Group by jornada
  const jornadas = useMemo(() => {
    const map = new Map<number, any[]>();
    allJogos.forEach((j: any) => {
      const arr = map.get(j.jornada) || [];
      arr.push(j);
      map.set(j.jornada, arr);
    });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [allJogos]);

  // Group by month
  const months = useMemo(() => {
    const map = new Map<string, any[]>();
    allJogos.forEach((j: any) => {
      const key = j.data?.substring(0, 7) ?? "sem-data";
      const arr = map.get(key) || [];
      arr.push(j);
      map.set(key, arr);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [allJogos]);

  const [currentJornada, setCurrentJornada] = useState(0);
  const [jornadaInit, setJornadaInit] = useState(false);

  // Default to the current jornada (closest to today, preferring one with pending games).
  useEffect(() => {
    if (jornadaInit || jornadas.length === 0) return;
    const today = new Date().toISOString().slice(0, 10);
    // Prefer the first jornada that still has pending games.
    let idx = jornadas.findIndex(([, games]) => games.some((g: any) => g.status !== "finalizado"));
    if (idx === -1) {
      // Otherwise, pick jornada with the date closest to today.
      let bestDiff = Infinity;
      jornadas.forEach(([, games], i) => {
        games.forEach((g: any) => {
          if (!g.data) return;
          const diff = Math.abs(new Date(g.data).getTime() - new Date(today).getTime());
          if (diff < bestDiff) { bestDiff = diff; idx = i; }
        });
      });
      if (idx === -1) idx = jornadas.length - 1;
    }
    setCurrentJornada(idx);
    setJornadaInit(true);
  }, [jornadas, jornadaInit]);

  // Reset selection when the active championship changes.
  useEffect(() => { setJornadaInit(false); setCurrentJornada(0); }, [effectiveCamp]);


  const renderMatch = (m: any) => {
    const finalizado = m.status === "finalizado";
    const casaWin = finalizado && m.resultado_casa > m.resultado_fora;
    const foraWin = finalizado && m.resultado_fora > m.resultado_casa;
    return (
      <div
        key={m.id}
        className="group relative overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary/50 hover:shadow-md"
      >
        <span
          className={`absolute inset-y-0 left-0 w-1 ${finalizado ? "bg-primary" : "bg-muted-foreground/25"}`}
          aria-hidden
        />
        <div className="p-3 pl-4 sm:p-4 sm:pl-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              {m.campeonato && (
                <span
                  className="truncate rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-foreground"
                  style={{ backgroundColor: m.campeonato?.cor_primaria || "hsl(var(--primary))" }}
                >
                  {m.campeonato?.nome}
                </span>
              )}
              <span className="shrink-0 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Jornada {m.jornada}
              </span>
            </div>
            <Badge variant={finalizado ? "default" : "outline"} className="shrink-0 text-[10px]">
              {finalizado ? "Terminado" : "Agendado"}
            </Badge>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="min-w-0 flex-1 text-right">
              <span className={`block break-words text-xs sm:text-sm ${casaWin ? "font-bold text-foreground" : "font-semibold text-foreground/80"}`}>
                {m.equipa_casa?.nome || equipaMap[m.equipa_casa_id] || "?"}
              </span>
            </div>
            <div className="w-[78px] shrink-0 text-center sm:w-[96px]">
              {finalizado ? (
                <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 font-heading text-base font-bold tabular-nums text-foreground sm:text-lg">
                  {m.resultado_casa} <span className="text-muted-foreground">–</span> {m.resultado_fora}
                </span>
              ) : (
                <span className="block rounded-lg bg-muted px-2 py-1 text-[10px] font-medium leading-tight text-muted-foreground sm:text-xs">
                  {formatDate(m.data)}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <span className={`block break-words text-xs sm:text-sm ${foraWin ? "font-bold text-foreground" : "font-semibold text-foreground/80"}`}>
                {m.equipa_fora?.nome || equipaMap[m.equipa_fora_id] || "?"}
              </span>
            </div>
          </div>

          {finalizado && (
            <p className="mt-2 text-center text-[10px] text-muted-foreground">{formatDate(m.data)}</p>
          )}

          <div className="mt-2 flex items-center justify-end gap-1 border-t border-border pt-2">
            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => setDetalhesJogo(m)}>
              <Eye className="h-3 w-3" /> Detalhes
            </Button>
            {canManage && (
              <Button variant={finalizado ? "outline" : "default"} size="sm" className="h-7 gap-1 text-xs" onClick={() => setResultadoJogo(m)}>
                <Goal className="h-3 w-3" /> {finalizado ? "Editar" : "Registar"}
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="hero-gradient py-10">
        <div className="container">
          <div className="flex items-center gap-3">
            <Calendar className="h-8 w-8 text-primary-foreground" />
            <h1 className="font-heading text-3xl font-bold text-primary-foreground">Calendário</h1>
          </div>
          <p className="mt-1 text-primary-foreground/70">Fase de liga/grupos — por jornada ou mês</p>
        </div>
      </div>

      <div className="container py-8">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          {!campeonatoAtivo && (
            <Select value={selectedCamp} onValueChange={setSelectedCamp}>
              <SelectTrigger className="w-full sm:w-[220px]"><SelectValue placeholder="Campeonato" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos campeonatos</SelectItem>
                {campeonatos.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <div className="flex rounded-lg border border-border overflow-hidden">
            <button
              className={`px-4 py-2 text-sm font-medium transition-colors ${viewMode === "jornada" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
              onClick={() => setViewMode("jornada")}
            >Jornadas</button>
            <button
              className={`px-4 py-2 text-sm font-medium transition-colors ${viewMode === "mes" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
              onClick={() => setViewMode("mes")}
            >Por Mês</button>
          </div>
          {temEliminatorias && (
            <Button asChild variant="outline" className="gap-2">
              <Link to={campeonatoAtivo ? `/liga/${campeonatoAtivo.id}/eliminatorias` : "/eliminatorias"}>
                <Trophy className="h-4 w-4" /> Ver Eliminatórias
              </Link>
            </Button>
          )}
        </div>


        {allJogos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card/50 py-12 text-center">
            <Calendar className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Ainda não há jogos agendados nesta fase.</p>
          </div>
        ) : viewMode === "jornada" ? (
          <div>
            {jornadas.length > 0 && (
              <div className="mb-4 space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4">
                <div className="flex items-center gap-3">
                  <button
                    aria-label="Jornada anterior"
                    disabled={currentJornada === 0}
                    onClick={() => setCurrentJornada(Math.max(0, currentJornada - 1))}
                    className="rounded-lg border border-border p-2 text-muted-foreground transition hover:bg-muted disabled:opacity-30"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <div className="min-w-0 flex-1 text-center">
                    <p className="font-heading text-base font-bold text-foreground sm:text-lg">
                      Jornada {jornadas[currentJornada]?.[0]}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {jornadas[currentJornada]?.[1]?.length} jogos ·{" "}
                      {jornadas[currentJornada]?.[1]?.filter((g: any) => g.status === "finalizado").length} concluídos
                      {" "}· {currentJornada + 1}/{jornadas.length}
                    </p>
                  </div>
                  <button
                    aria-label="Jornada seguinte"
                    disabled={currentJornada === jornadas.length - 1}
                    onClick={() => setCurrentJornada(Math.min(jornadas.length - 1, currentJornada + 1))}
                    className="rounded-lg border border-border p-2 text-muted-foreground transition hover:bg-muted disabled:opacity-30"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
                <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
                  {jornadas.map(([num, games], i) => {
                    const done = games.every((g: any) => g.status === "finalizado");
                    const active = i === currentJornada;
                    return (
                      <button
                        key={num}
                        onClick={() => setCurrentJornada(i)}
                        className={`h-8 min-w-8 shrink-0 rounded-lg border px-2 text-xs font-semibold transition ${
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : done
                              ? "border-border bg-muted text-muted-foreground"
                              : "border-border bg-background text-foreground hover:bg-muted"
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="space-y-3">
              {jornadas[currentJornada]?.[1]?.map(renderMatch)}
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {months.map(([key, games]) => (
              <div key={key}>
                <h3 className="mb-3 font-heading text-lg font-bold capitalize text-foreground">{formatMonth(key)}</h3>
                <div className="space-y-3">{games.map(renderMatch)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      <RegistarResultadoDialog jogo={resultadoJogo} onClose={() => setResultadoJogo(null)} />
      <JogoDetalhesDialog jogo={detalhesJogo} onClose={() => setDetalhesJogo(null)} />
      <Footer />
    </div>
  );
};

export default Calendario;
