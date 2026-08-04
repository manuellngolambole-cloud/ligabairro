import { jogosEliminatoria, jogosLiga } from "@/lib/fases";

export interface CampeaoInfo {
  campeonato_id: string;
  equipa_id: string;
  nome: string;
  logotipo_url?: string | null;
  motivo: string;
  /** Resultado da final, quando aplicável. */
  final?: { casa: string; fora: string; placar: string } | null;
}

const vencedorDoJogo = (j: any): string | null => {
  if (j?.status !== "finalizado") return null;
  if (j.resultado_casa > j.resultado_fora) return j.equipa_casa_id;
  if (j.resultado_fora > j.resultado_casa) return j.equipa_fora_id;
  if (j.penaltis_casa != null && j.penaltis_fora != null && j.penaltis_casa !== j.penaltis_fora) {
    return j.penaltis_casa > j.penaltis_fora ? j.equipa_casa_id : j.equipa_fora_id;
  }
  return null;
};

/**
 * Determina o campeão de uma edição:
 * - competições com mata-mata: vencedor da final;
 * - liga/grupos: líder da classificação depois de todos os jogos concluídos.
 */
export function determinarCampeao(
  campeonatoId: string,
  jogos: any[],
  classificacao: any[],
  equipas: any[] = []
): CampeaoInfo | null {
  const doCamp = jogos.filter((j) => j.campeonato_id === campeonatoId);
  if (doCamp.length === 0) return null;

  const nomeDe = (id: string) =>
    equipas.find((e: any) => e.id === id)?.nome ??
    classificacao.find((c: any) => c.equipa_id === id)?.nome ??
    doCamp.find((j) => j.equipa_casa_id === id)?.equipa_casa?.nome ??
    doCamp.find((j) => j.equipa_fora_id === id)?.equipa_fora?.nome ??
    "Campeão";
  const logoDe = (id: string) => equipas.find((e: any) => e.id === id)?.logotipo_url ?? null;

  const elim = jogosEliminatoria(doCamp);
  const final = elim.filter((j: any) => j.fase_jogo === "final").sort((a: any, b: any) => (a.data ?? "").localeCompare(b.data ?? "")).pop();
  if (final) {
    const vencedor = vencedorDoJogo(final);
    if (!vencedor) return null;
    return {
      campeonato_id: campeonatoId,
      equipa_id: vencedor,
      nome: nomeDe(vencedor),
      logotipo_url: logoDe(vencedor),
      motivo: "Vencedor da Final",
      final: {
        casa: nomeDe(final.equipa_casa_id),
        fora: nomeDe(final.equipa_fora_id),
        placar:
          final.penaltis_casa != null && final.penaltis_fora != null
            ? `${final.resultado_casa} - ${final.resultado_fora} (${final.penaltis_casa}-${final.penaltis_fora} gp)`
            : `${final.resultado_casa} - ${final.resultado_fora}`,
      },
    };
  }

  // Se ainda existem eliminatórias por decidir, não há campeão.
  if (elim.length > 0) return null;

  const liga = jogosLiga(doCamp);
  if (liga.length === 0) return null;
  if (liga.some((j: any) => j.status !== "finalizado")) return null;

  const tabela = classificacao
    .filter((c: any) => c.campeonato_id === campeonatoId)
    .sort((a: any, b: any) =>
      b.pontos - a.pontos || b.saldo_golos - a.saldo_golos || b.golos_marcados - a.golos_marcados
    );
  const lider = tabela[0];
  if (!lider) return null;
  return {
    campeonato_id: campeonatoId,
    equipa_id: lider.equipa_id,
    nome: lider.nome ?? nomeDe(lider.equipa_id),
    logotipo_url: logoDe(lider.equipa_id),
    motivo: `Campeão da liga · ${lider.pontos} pts`,
  };
}
