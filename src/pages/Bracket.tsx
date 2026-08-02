import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCampeonato, useJogos, useClassificacao, useBulkCreateJogos, useEquipas } from "@/hooks/useDatabase";
import { useCampeonatoAtivo } from "@/contexts/CampeonatoAtivoContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Trophy, Lock, Loader2 } from "lucide-react";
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

  const ultimaFase = fases.length ? fases[fases.length - 1] : null;
  const vencedoresUltima = useMemo(
    () => (ultimaFase ? vencedoresDaFase(ultimaFase[1]) : null),
    [ultimaFase]
  );
  const podeGerarProxima =
    !!ultimaFase && !!vencedoresUltima && vencedoresUltima.length >= 2 && !!proximaFase(ultimaFase[0]);

  const criarJogos = async (matches: any[]) => {
    await bulkCreateJogos.mutateAsync(
      matches.map((m) => ({
        campeonato_id: campId!,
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

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="py-8" style={{ background: `linear-gradient(135deg, ${cor}ee, ${cor}88)` }}>
        <div className="container flex items-center gap-3">
          <Trophy className="h-8 w-8 text-primary-foreground" />
          <div>
            <h1 className="font-heading text-2xl font-bold text-primary-foreground sm:text-3xl">
              Eliminatórias
            </h1>
            <p className="text-primary-foreground/70">{campeonato?.nome}</p>
          </div>
        </div>
      </div>

      <div className="container py-8">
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
            <div className="overflow-x-auto pb-4">
              <div className="flex gap-6 min-w-max">
                {fases.map(([fase, list]) => (
                  <div key={fase} className="flex flex-col gap-4 min-w-[240px] sm:min-w-[260px]">
                    <h3 className="text-center font-heading text-sm font-bold uppercase tracking-wider text-muted-foreground">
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
                              <span>Chave {j.bracket_slot ?? "-"}</span>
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
          </>
        )}
      </div>
      <JogoDetalhesDialog jogo={detalhes} onClose={() => setDetalhes(null)} />
      <Footer />
    </div>
  );
};

export default Bracket;
