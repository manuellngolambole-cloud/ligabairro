import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  const bracketViewportRef = useRef<HTMLDivElement>(null);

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
        const porChave = new Map<string | number, any[]>();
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
  const canvasWidth = Math.max(960, fasesSemFinal.length * 524 + 384);

  const ajustarArvoreCompleta = useCallback(() => {
    const viewport = bracketViewportRef.current;
    if (!viewport) return;
    const margem = 16;
    const larguraDisponivel = Math.max(1, viewport.clientWidth - margem);
    const alturaDisponivel = Math.max(1, viewport.clientHeight - margem);
    const zoomCompleto = Math.min(larguraDisponivel / canvasWidth, alturaDisponivel / canvasHeight, 1);
    setZoom(Math.max(0.12, Number(zoomCompleto.toFixed(3))));
    viewport.scrollTo({ left: 0, top: 0 });
  }, [canvasHeight, canvasWidth]);

  useEffect(() => {
    if (jogosKO.length === 0) return;
    const frame = window.requestAnimationFrame(ajustarArvoreCompleta);
    const viewport = bracketViewportRef.current;
    if (!viewport) return () => window.cancelAnimationFrame(frame);
    const observer = new ResizeObserver(ajustarArvoreCompleta);
    observer.observe(viewport);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [ajustarArvoreCompleta, jogosKO.length]);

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
                    Gerar {ultimaFase ? FASE_LABEL[proximaFase(ultimaFase[0]) ?? ""] : "próxima fase"}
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
            <div className="overflow-hidden rounded-lg border border-border bg-sport-dark shadow-elevated">
              <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-primary-foreground/15 bg-sport-dark px-3 py-2 sm:px-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-sport-gold" />
                    <h2 className="font-heading text-base font-bold text-primary-foreground sm:text-lg">Caminho até à Final</h2>
                  </div>
                  <p className="text-[10px] text-primary-foreground/60 sm:text-xs">Todos os jogos até à final numa única árvore</p>
                </div>
                <div className="flex items-center gap-1 rounded-md border border-primary-foreground/15 bg-primary-foreground/5 p-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" onClick={() => setZoom((valor) => Math.max(0.12, Number((valor - 0.1).toFixed(2))))} title="Diminuir zoom" aria-label="Diminuir zoom">
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                  <span className="w-10 text-center text-[10px] font-bold tabular-nums text-primary-foreground">{Math.round(zoom * 100)}%</span>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" onClick={() => setZoom((valor) => Math.min(1.25, Number((valor + 0.1).toFixed(2))))} title="Aumentar zoom" aria-label="Aumentar zoom">
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" onClick={ajustarArvoreCompleta} title="Ver árvore completa" aria-label="Ver árvore completa">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="hidden h-8 w-8 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground sm:inline-flex" onClick={() => setZoom(0.85)} title="Repor zoom" aria-label="Repor zoom">
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div ref={bracketViewportRef} className="bracket-viewport relative h-[62vh] min-h-[360px] max-h-[720px] overflow-auto overscroll-contain bg-sport-dark sm:h-[70vh]">
                <div
                  className="bracket-canvas relative mx-auto origin-top-left"
                  style={{ width: canvasWidth * zoom, height: canvasHeight * zoom }}
                >
                  <div
                    className="absolute left-0 top-0 flex items-stretch gap-8 px-10 py-7"
                    style={{ width: canvasWidth, height: canvasHeight, transform: `scale(${zoom})`, transformOrigin: "top left" }}
                  >
                    <div className="pointer-events-none absolute inset-0 opacity-20" aria-hidden>
                      <div className="absolute inset-x-0 top-1/2 h-px bg-primary-foreground/30" />
                      <div className="absolute inset-y-0 left-1/2 w-px bg-primary-foreground/20" />
                    </div>

                    <div className="flex flex-1 items-stretch justify-end gap-8">{renderRamo("left")}</div>

                    <section className="relative z-10 flex w-[240px] shrink-0 flex-col items-center justify-center">
                      <div className="mb-4 text-center">
                        <Maximize2 className="mx-auto mb-2 h-4 w-4 text-sport-gold" />
                        <p className="font-heading text-sm font-bold uppercase text-primary-foreground">Final</p>
                        <p className="text-[9px] uppercase text-primary-foreground/55">O último desafio</p>
                      </div>
                      {finalAgrupada?.confrontos[0] ? (
                        <MatchCard confronto={finalAgrupada.confrontos[0]} final />
                      ) : (
                        <div className="flex h-32 w-[220px] items-center justify-center rounded-md border border-dashed border-primary-foreground/25 bg-primary-foreground/5 px-4 text-center text-xs text-primary-foreground/55">
                          Final por definir
                        </div>
                      )}
                      <div className={`mt-5 w-[220px] rounded-md border p-4 text-center ${campeaoInfo ? "border-sport-gold bg-sport-gold/10" : "border-primary-foreground/20 bg-primary-foreground/5"}`}>
                        <Trophy className={`mx-auto mb-2 h-8 w-8 ${campeaoInfo ? "text-sport-gold" : "text-primary-foreground/30"}`} />
                        <p className="text-[9px] font-bold uppercase text-primary-foreground/55">Campeão</p>
                        {campeaoInfo ? (
                          <div className="mt-2 flex items-center justify-center gap-2">
                            {equipaLogo(campeaoInfo.id) && <img src={equipaLogo(campeaoInfo.id) ?? ""} alt="" className="h-8 w-8 rounded-sm object-cover" />}
                            <p className="max-w-[155px] truncate font-heading text-base font-bold text-primary-foreground">{campeaoInfo.nome}</p>
                          </div>
                        ) : (
                          <p className="mt-1 text-xs font-medium text-primary-foreground/50">Por definir</p>
                        )}
                      </div>
                    </section>

                    <div className="flex flex-1 items-stretch justify-start gap-8">{renderRamo("right")}</div>
                  </div>
                </div>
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
