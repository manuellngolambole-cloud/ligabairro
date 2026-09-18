import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonato, useJogos, useClassificacao, useBulkCreateJogos, useEquipas } from "@/hooks/useDatabase";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Trophy, Lock, Loader2, ZoomIn, ZoomOut, RotateCcw, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/formatDate";
import JogoDetalhesDialog from "@/components/JogoDetalhesDialog";
import {
  FASES_ELIMINATORIAS,
  FASE_LABEL,
  jogosEliminatoria,
  jogosLiga,
  ligaConcluida,
  proximaFase,
} from "@/lib/fases";
import { generateFaseEliminatoria, vencedoresDaFase } from "@/utils/generateCalendar";
import { apuradosParaEliminatoria, gerarPrimeiraEliminatoria } from "@/utils/calendarEngine";

const Bracket = () => {
  const { id } = useParams();
  const { campeonatoAtivo } = useCampeonatoAtivo();
  const campId = id || campeonatoAtivo?.id;
  const { data: campeonato } = useCampeonato(campId);
  const { data: todosJogos = [] } = useJogos(campId);
  const { data: classificacao = [] } = useClassificacao(campId);
  const { data: equipas = [] } = useEquipas(campId);
  const { user, role } = useAuth();
  const bulkCreateJogos = useBulkCreateJogos();
  const { toast } = useToast();
  const canManage = role === "superadmin" || role === "admin_campeonato";
  const [detalhes, setDetalhes] = useState<any>(null);
  const [gerando, setGerando] = useState(false);
  const [zoom, setZoom] = useState(0.85);

  const jogosLigaFase = useMemo(() => jogosLiga(todosJogos as any[]), [todosJogos]);
  const jogosKO = useMemo(() => jogosEliminatoria(todosJogos as any[]), [todosJogos]);

  const ligaTerminada = useMemo(() => ligaConcluida(todosJogos as any[]), [todosJogos]);
  const ligaFeitos = jogosLigaFase.filter((j: any) => j.status === "finalizado").length;
  const tipo = (campeonato as any)?.tipo_competicao || "liga_corrida";
  const eliminatoriaDireta = tipo === "eliminatoria_direta";
  const idaEVolta = (campeonato as any)?.ida_e_volta !== false;

  const fases = useMemo(() => {
    const map = new Map<string, any[]>();
    jogosKO.forEach((j: any) => {
      const arr = map.get(j.fase_jogo) || [];
      arr.push(j);
      map.set(j.fase_jogo, arr);
    });
    const ordered = Array.from(map.entries()).sort(
      (a, b) =>
        (FASES_ELIMINATORIAS as readonly string[]).indexOf(a[0]) -
        (FASES_ELIMINATORIAS as readonly string[]).indexOf(b[0])
    );
    return ordered.map(([fase, list]) => [
      fase,
      list.sort(
        (a: any, b: any) =>
          (a.bracket_slot ?? 0) - (b.bracket_slot ?? 0) || (a.jornada ?? 0) - (b.jornada ?? 0)
      ),
    ]) as [string, any[]][];
  }, [jogosKO]);

  const eliminatoriasAgrupadas = useMemo(
    () =>
      fases.map(([fase, jogos]) => {
        const porChave = new Map<number, any[]>();
        jogos.forEach((jogo: any) => {
          const chave = jogo.bracket_slot ?? jogo.id;
          const partidas = porChave.get(chave) ?? [];
          partidas.push(jogo);
          porChave.set(chave, partidas);
        });
        return {
          fase,
          confrontos: Array.from(porChave.entries())
            .sort(([a], [b]) => Number(a) - Number(b))
            .map(([slot, partidas]) => ({
              slot,
              partidas: partidas.sort((a: any, b: any) => (a.jornada ?? 0) - (b.jornada ?? 0)),
            })),
        };
      }),
    [fases]
  );

  const ultimaFase = fases.length ? fases[fases.length - 1] : null;
  const vencedoresUltima = useMemo(
    () => (ultimaFase ? vencedoresDaFase(ultimaFase[1]) : null),
    [ultimaFase]
  );
  const podeGerarProxima =
    !!ultimaFase && !!vencedoresUltima && vencedoresUltima.length >= 2 && !!proximaFase(ultimaFase[0]);

  const criarJogos = async (matches: any[]) => {
    if (!campId) throw new Error("Campeonato não selecionado");
    await bulkCreateJogos.mutateAsync(
      matches.map((m) => ({
        campeonato_id: campId,
        equipa_casa_id: m.equipa_casa_id,
        equipa_fora_id: m.equipa_fora_id,
        jornada: m.jornada,
        data: m.data,
        fase_jogo: m.fase_jogo ?? null,
        bracket_slot: m.bracket_slot ?? null,
        status: "pendente" as const,
        created_by: user?.id,
      }))
    );
  };

  const handleGerarPrimeiraFase = async () => {
    const apurados = apuradosParaEliminatoria(
      (campeonato ?? {}) as any,
      classificacao as any[],
      equipas as any[]
    );
    const { matches, fase, error } = gerarPrimeiraEliminatoria(
      (campeonato ?? {}) as any,
      apurados,
      new Date().toISOString().split("T")[0]
    );
    if (error || !fase) {
      toast({ title: error || "Equipas insuficientes", variant: "destructive" });
      return;
    }
    setGerando(true);
    try {
      await criarJogos(matches);
      toast({ title: `${FASE_LABEL[fase] ?? fase} gerada com ${apurados.length} equipas apuradas!` });
    } catch (e: any) {
      toast({ title: "Erro", description: e.message, variant: "destructive" });
    } finally {
      setGerando(false);
    }
  };

  const handleGerarProxima = async () => {
    if (!ultimaFase || !vencedoresUltima) return;
    const seguinte = proximaFase(ultimaFase[0]);
    if (!seguinte) return;
    setGerando(true);
    try {
      await criarJogos(
        generateFaseEliminatoria(
          vencedoresUltima.map((v) => v.vencedor),
          seguinte,
          new Date().toISOString().split("T")[0],
          idaEVolta
        )
      );
      toast({ title: `${FASE_LABEL[seguinte]} gerada com os vencedores!` });
    } catch (e: any) {
      toast({ title: "Erro", description: e.message, variant: "destructive" });
    } finally {
      setGerando(false);
    }
  };

  // Progressão automática: assim que uma fase termina, cria a fase seguinte
  // com os vencedores, sem intervenção manual.
  const autoGerado = useRef<string | null>(null);
  useEffect(() => {
    if (!canManage || gerando || !podeGerarProxima || !ultimaFase) return;
    const chave = `${campId}:${ultimaFase[0]}`;
    if (autoGerado.current === chave) return;
    autoGerado.current = chave;
    handleGerarProxima();
  }, [canManage, gerando, podeGerarProxima, ultimaFase?.[0], campId]);

  // Primeira fase automática: assim que a liga/grupos termina.
  useEffect(() => {
    if (!canManage || gerando || eliminatoriaDireta) return;
    if (jogosKO.length > 0 || !ligaTerminada || (classificacao as any[]).length === 0) return;
    const chave = `${campId}:primeira`;
    if (autoGerado.current === chave) return;
    autoGerado.current = chave;
    handleGerarPrimeiraFase();
  }, [canManage, gerando, eliminatoriaDireta, jogosKO.length, ligaTerminada, classificacao, campId]);

  const cor = (campeonato as any)?.cor_primaria || "hsl(var(--primary))";
  const bloqueado = !eliminatoriaDireta && !ligaTerminada;

  const fasesSemFinal = eliminatoriasAgrupadas.filter(({ fase }) => fase !== "final");
  const finalAgrupada = eliminatoriasAgrupadas.find(({ fase }) => fase === "final");
  const primeiraFase = fasesSemFinal[0];
  const maxConfrontosRamo = Math.max(1, Math.ceil((primeiraFase?.confrontos.length ?? 2) / 2));
  const canvasHeight = Math.max(560, maxConfrontosRamo * 132);
  const canvasWidth = Math.max(960, fasesSemFinal.length * 430 + 340);

  const equipaLogo = (id?: string | null) =>
    (equipas as any[]).find((equipa: any) => equipa.id === id)?.logotipo_url ?? null;

  const resultadoConfronto = (partidas: any[]) => {
    const primeiro = partidas[0];
    if (!primeiro) return { casa: 0, fora: 0, completo: false, casaWin: false, foraWin: false };
    const completo = partidas.every((partida) => partida.status === "finalizado");
    let casa = 0;
    let fora = 0;
    partidas.forEach((partida) => {
      if (partida.equipa_casa_id === primeiro.equipa_casa_id) {
        casa += partida.resultado_casa ?? 0;
        fora += partida.resultado_fora ?? 0;
      } else {
        casa += partida.resultado_fora ?? 0;
        fora += partida.resultado_casa ?? 0;
      }
    });
    const ultima = partidas[partidas.length - 1];
    const penCasa = ultima?.equipa_casa_id === primeiro.equipa_casa_id ? ultima?.penaltis_casa : ultima?.penaltis_fora;
    const penFora = ultima?.equipa_fora_id === primeiro.equipa_fora_id ? ultima?.penaltis_fora : ultima?.penaltis_casa;
    const casaWin = completo && (casa > fora || (casa === fora && penCasa != null && penFora != null && penCasa > penFora));
    const foraWin = completo && (fora > casa || (casa === fora && penCasa != null && penFora != null && penFora > penCasa));
    return { casa, fora, completo, casaWin, foraWin, penCasa, penFora };
  };

  const MatchCard = ({ confronto, lado = "left", final = false }: { confronto: any; lado?: "left" | "right"; final?: boolean }) => {
    const primeiro = confronto.partidas[0];
    if (!primeiro) return null;
    const resultado = resultadoConfronto(confronto.partidas);
    const equipasConfronto = [
      { id: primeiro.equipa_casa_id, nome: primeiro.equipa_casa?.nome, golos: resultado.casa, venceu: resultado.casaWin, pen: resultado.penCasa },
      { id: primeiro.equipa_fora_id, nome: primeiro.equipa_fora?.nome, golos: resultado.fora, venceu: resultado.foraWin, pen: resultado.penFora },
    ];
    return (
      <button
        type="button"
        onClick={() => setDetalhes(confronto.partidas[confronto.partidas.length - 1])}
        className={`bracket-match group relative w-[220px] overflow-visible rounded-md border bg-card text-left shadow-md transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-xl ${final ? "border-primary ring-2 ring-primary/20" : "border-border"}`}
        data-side={lado}
      >
        <div className="flex h-7 items-center justify-between rounded-t-md border-b border-border bg-muted/70 px-2 text-[9px] font-bold uppercase text-muted-foreground">
          <span>Chave {confronto.slot}</span>
          <span>{confronto.partidas.length > 1 ? "Agregado" : formatDate(primeiro.data)}</span>
        </div>
        {equipasConfronto.map((equipa, index) => {
          const logo = equipaLogo(equipa.id);
          return (
            <div key={equipa.id ?? index} className={`flex h-10 items-center gap-2 px-2 ${index === 0 ? "border-b border-border/70" : ""} ${equipa.venceu ? "bg-primary/10" : ""}`}>
              <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border bg-background text-[9px] font-bold text-muted-foreground">
                {logo ? <img src={logo} alt="" className="h-full w-full object-cover" /> : (equipa.nome ?? "?").slice(0, 2).toUpperCase()}
              </div>
              <span className={`min-w-0 flex-1 truncate text-xs ${equipa.venceu ? "font-bold text-foreground" : "font-medium text-foreground/80"}`}>
                {equipa.nome ?? "A definir"}
              </span>
              {equipa.pen != null && resultado.completo && <span className="text-[9px] tabular-nums text-muted-foreground">({equipa.pen})</span>}
              <span className={`flex h-6 min-w-6 items-center justify-center rounded-sm text-sm font-black tabular-nums ${equipa.venceu ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                {resultado.completo ? equipa.golos : "–"}
              </span>
            </div>
          );
        })}
        <div className="flex h-6 items-center justify-between rounded-b-md bg-card px-2 text-[9px] text-muted-foreground">
          <span>{resultado.completo ? "Finalizado" : "Por disputar"}</span>
          {confronto.partidas.length > 1 && <span>Ida e volta</span>}
        </div>
      </button>
    );
  };

  const campeaoInfo = (() => {
    const confrontoFinal = finalAgrupada?.confrontos[0];
    if (!confrontoFinal) return null;
    const primeiro = confrontoFinal.partidas[0];
    const resultado = resultadoConfronto(confrontoFinal.partidas);
    if (!resultado.completo || (!resultado.casaWin && !resultado.foraWin)) return null;
    const casa = resultado.casaWin;
    return {
      id: casa ? primeiro.equipa_casa_id : primeiro.equipa_fora_id,
      nome: casa ? primeiro.equipa_casa?.nome : primeiro.equipa_fora?.nome,
    };
  })();

  const renderRamo = (lado: "left" | "right") => {
    const colunas = lado === "left" ? fasesSemFinal : [...fasesSemFinal].reverse();
    return colunas.map(({ fase, confrontos }, colunaIndex) => {
      const metade = Math.ceil(confrontos.length / 2);
      const ramo = lado === "left" ? confrontos.slice(0, metade) : confrontos.slice(metade);
      const ordem = lado === "right" ? [...ramo].reverse() : ramo;
      return (
        <section key={`${lado}-${fase}`} className="flex w-[230px] shrink-0 flex-col">
          <div className="mb-3 text-center">
            <p className="font-heading text-sm font-bold uppercase text-primary-foreground">{FASE_LABEL[fase] ?? fase}</p>
            <p className="text-[9px] uppercase text-primary-foreground/55">{ordem.length} confrontos</p>
          </div>
          <div className="flex flex-1 flex-col items-center justify-around gap-4">
            {ordem.map((confronto) => <MatchCard key={`${fase}-${confronto.slot}`} confronto={confronto} lado={lado} />)}
          </div>
        </section>
      );
    });
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="py-5 sm:py-8" style={{ background: `linear-gradient(135deg, ${cor}ee, ${cor}88)` }}>
        <div className="container flex items-center gap-3">
          <Trophy className="h-6 w-6 shrink-0 text-primary-foreground sm:h-8 sm:w-8" />
          <div className="min-w-0">
            <h1 className="font-heading text-xl font-bold text-primary-foreground sm:text-3xl">
              Eliminatórias
            </h1>
            <p className="truncate text-sm text-primary-foreground/70">{campeonato?.nome}</p>
          </div>
        </div>
      </div>

      <div className="container py-5 sm:py-8">

        {jogosKO.length === 0 && bloqueado && (
          <div className="rounded-xl border border-border bg-card p-6 text-center">
            <Lock className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
            <h2 className="font-heading text-lg font-bold text-foreground">
              Fase eliminatória bloqueada
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              A fase de liga/grupos tem de terminar primeiro — {ligaFeitos} de {jogosLigaFase.length}{" "}
              jogos concluídos.
            </p>
          </div>
        )}

        {jogosKO.length === 0 && !bloqueado && (
          <div className="rounded-xl border border-border bg-card p-6 text-center">
            <Trophy className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Ainda não há jogos eliminatórios. {canManage ? "Gere a primeira fase com as equipas apuradas." : ""}
            </p>
            {canManage && (
              <Button className="mt-4 gap-2" onClick={handleGerarPrimeiraFase} disabled={gerando}>
                {gerando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />}
                Gerar fase eliminatória
              </Button>
            )}
          </div>
        )}

        {jogosKO.length > 0 && (
          <>
            {canManage && (
              <div className="mb-4 flex flex-wrap items-center gap-3">
                {podeGerarProxima ? (
                  <Button className="gap-2" onClick={handleGerarProxima} disabled={gerando}>
                    {gerando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />}
                    Gerar {FASE_LABEL[proximaFase(ultimaFase![0])!]}
                  </Button>
                ) : (
                  ultimaFase &&
                  proximaFase(ultimaFase[0]) && (
                    <p className="text-sm text-muted-foreground">
                      Conclua todos os jogos de {FASE_LABEL[ultimaFase[0]] ?? ultimaFase[0]} (incluindo
                      pénaltis em caso de empate) para apurar os vencedores.
                    </p>
                  )
                )}
              </div>
            )}
            <div className="pb-4 sm:overflow-x-auto">
              <div className="flex flex-col gap-5 sm:min-w-max sm:flex-row sm:gap-8">
                {fases.map(([fase, list], fi) => {
                  const concluidos = list.filter((j: any) => j.status === "finalizado").length;
                  const completa = concluidos === list.length;
                  return (
                    <div key={fase} className="flex w-full min-w-0 flex-col gap-3 sm:w-auto sm:min-w-[280px] sm:gap-4">
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 sm:block sm:text-center">
                        <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-foreground">
                          {FASE_LABEL[fase] ?? fase}
                        </h3>
                        <p className={`text-[10px] font-medium ${completa ? "text-primary" : "text-muted-foreground"}`}>
                          {concluidos}/{list.length} jogos
                        </p>
                      </div>
                      <div className="flex flex-1 flex-col justify-around gap-3">

                        {list.map((j: any) => {
                          const finalizado = j.status === "finalizado";
                          const pc = j.penaltis_casa ?? null;
                          const pf = j.penaltis_fora ?? null;
                          const casaWin =
                            finalizado &&
                            (j.resultado_casa > j.resultado_fora ||
                              (j.resultado_casa === j.resultado_fora && pc != null && pf != null && pc > pf));
                          const foraWin =
                            finalizado &&
                            (j.resultado_fora > j.resultado_casa ||
                              (j.resultado_casa === j.resultado_fora && pc != null && pf != null && pf > pc));
                          return (
                            <button
                              key={j.id}
                              onClick={() => setDetalhes(j)}
                              className="group relative w-full overflow-hidden rounded-xl border border-border bg-card p-3 text-left transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-lg"
                            >
                              <span
                                className={`absolute inset-y-0 left-0 w-1 ${finalizado ? "bg-primary" : "bg-muted-foreground/25"}`}
                                aria-hidden
                              />
                              <div className="mb-1.5 flex items-center justify-between pl-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                                <span className="rounded bg-muted px-1.5 py-0.5 font-semibold">
                                  Chave {j.bracket_slot ?? "-"}
                                </span>
                                <span>{formatDate(j.data)}</span>
                              </div>
                              {[
                                { nome: j.equipa_casa?.nome, golos: j.resultado_casa, win: casaWin, pen: pc },
                                { nome: j.equipa_fora?.nome, golos: j.resultado_fora, win: foraWin, pen: pf },
                              ].map((t, i) => (
                                <div
                                  key={i}
                                  className={`flex items-center gap-2 rounded-md py-1 pl-1.5 pr-1 text-sm ${
                                    t.win ? "bg-primary/10 font-bold text-foreground" : "text-foreground/70"
                                  }`}
                                >
                                  <span className="w-3 shrink-0 text-primary">{t.win ? "✓" : ""}</span>
                                  <span className="min-w-0 flex-1 truncate">{t.nome ?? "A definir"}</span>
                                  {pc != null && pf != null && finalizado && (
                                    <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">({t.pen ?? 0})</span>
                                  )}
                                  <span className="w-4 shrink-0 text-right tabular-nums">
                                    {finalizado ? t.golos : "–"}
                                  </span>
                                </div>
                              ))}
                              {!finalizado && (
                                <p className="mt-1 pl-1.5 text-[10px] text-muted-foreground">Por disputar</p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {/* Campeão */}
                {(() => {
                  const finalFase = fases.find(([f]) => f === "final");
                  const finalJogo = finalFase?.[1]?.find((j: any) => j.status === "finalizado");
                  if (!finalJogo) return null;
                  const pc = finalJogo.penaltis_casa ?? 0;
                  const pf = finalJogo.penaltis_fora ?? 0;
                  const campeao =
                    finalJogo.resultado_casa > finalJogo.resultado_fora ||
                    (finalJogo.resultado_casa === finalJogo.resultado_fora && pc > pf)
                      ? finalJogo.equipa_casa?.nome
                      : finalJogo.equipa_fora?.nome;
                  if (!campeao) return null;
                  return (
                    <div className="flex w-full min-w-0 flex-col justify-center sm:w-auto sm:min-w-[200px]">
                      <div className="rounded-xl border-2 border-primary bg-primary/10 p-4 text-center">
                        <Trophy className="mx-auto mb-2 h-8 w-8 text-primary" />
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Campeão
                        </p>
                        <p className="font-heading text-lg font-bold text-foreground">{campeao}</p>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </>
        )}
      </div>
      <JogoDetalhesDialog jogo={detalhes} onClose={() => setDetalhes(null)} />
      <Footer />
    </div>
  );
};

export default Bracket;
