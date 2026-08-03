// MOTOR ÚNICO de geração de calendário.
// Todas as páginas (painel do SuperAdministrador, detalhe do campeonato,
// eliminatórias) devem usar exclusivamente estas funções.

import {
  CalendarMatch,
  generateRoundRobin,
  generateGrupos,
  generateFaseEliminatoria,
} from "./generateCalendar";
import { faseParaEquipas } from "@/lib/fases";

export interface CampeonatoConfig {
  id?: string;
  tipo_competicao?: string | null;
  num_grupos?: number | null;
  equipas_por_grupo?: number | null;
  qualificados_por_grupo?: number | null;
  fase_inicial_eliminatoria?: string | null;
  ida_e_volta?: boolean | null;
  num_equipas?: number | null;
}

export interface EquipaMin {
  id: string;
  grupo_id?: string | null;
  nome?: string;
}

export interface GerarCalendarioParams {
  campeonato: CampeonatoConfig;
  equipas: EquipaMin[];
  startDate?: string;
  daysBetweenRounds?: number;
  /** Apenas aplicável a liga corrida. */
  targetJornadas?: number;
}

export interface GerarCalendarioResult {
  matches: CalendarMatch[];
  error?: string;
  tipo: string;
}

const hoje = () => new Date().toISOString().split("T")[0];

/** Emparelhamento por seed: 1º vs último, 2º vs penúltimo... */
export function emparelharPorSeed(ordenadas: string[]): string[] {
  const pares: string[] = [];
  for (let i = 0; i < ordenadas.length / 2; i++) {
    pares.push(ordenadas[i], ordenadas[ordenadas.length - 1 - i]);
  }
  return pares;
}

/** Maior potência de 2 <= n (mínimo 2). */
export const potenciaDe2 = (n: number) => 2 ** Math.floor(Math.log2(Math.max(n, 1)));

/**
 * Gera o calendário respeitando integralmente a configuração do campeonato.
 * - liga_corrida        -> apenas jornadas (round-robin)
 * - grupos_eliminatorias-> apenas jornadas da fase de grupos (a eliminatória
 *                          é gerada depois, automaticamente, ao terminar os grupos)
 * - eliminatoria_direta -> apenas confrontos eliminatórios
 */
export function gerarCalendarioCampeonato({
  campeonato,
  equipas,
  startDate = hoje(),
  daysBetweenRounds = 7,
  targetJornadas,
}: GerarCalendarioParams): GerarCalendarioResult {
  const tipo = campeonato?.tipo_competicao || "liga_corrida";
  const idaVolta = campeonato?.ida_e_volta !== false;

  if (equipas.length < 2) {
    return { matches: [], tipo, error: "O campeonato precisa de pelo menos 2 equipas." };
  }

  if (tipo === "grupos_eliminatorias") {
    const grouped: Record<string, string[]> = {};
    for (const e of equipas) {
      if (!e.grupo_id) continue;
      (grouped[e.grupo_id] ||= []).push(e.id);
    }
    const validos = Object.values(grouped).filter((g) => g.length >= 2);
    if (validos.length === 0) {
      return {
        matches: [],
        tipo,
        error:
          "Atribua as equipas aos grupos antes de gerar o calendário (cada grupo precisa de pelo menos 2 equipas).",
      };
    }
    return {
      tipo,
      matches: generateGrupos(grouped, startDate, daysBetweenRounds, idaVolta),
    };
  }

  if (tipo === "eliminatoria_direta") {
    const embaralhadas = [...equipas.map((e) => e.id)].sort(() => Math.random() - 0.5);
    const size = potenciaDe2(embaralhadas.length);
    if (size < 2) {
      return { matches: [], tipo, error: "Equipas insuficientes para uma eliminatória." };
    }
    const apuradas = embaralhadas.slice(0, size);
    const fase = faseParaEquipas(apuradas.length);
    return {
      tipo,
      matches: generateFaseEliminatoria(
        emparelharPorSeed(apuradas),
        fase,
        startDate,
        idaVolta,
        daysBetweenRounds
      ),
    };
  }

  // liga_corrida (default)
  return {
    tipo: "liga_corrida",
    matches: generateRoundRobin(
      equipas.map((e) => e.id),
      startDate,
      daysBetweenRounds,
      targetJornadas && targetJornadas > 0 ? targetJornadas : undefined,
      idaVolta
    ),
  };
}

export interface ClassificacaoRow {
  equipa_id?: string | null;
  grupo_id?: string | null;
  [k: string]: any;
}

/**
 * Determina as equipas apuradas para a primeira fase eliminatória,
 * respeitando `qualificados_por_grupo` quando existem grupos.
 * A classificação recebida deve vir já ordenada (melhor primeiro).
 */
export function apuradosParaEliminatoria(
  campeonato: CampeonatoConfig,
  classificacao: ClassificacaoRow[],
  equipas: EquipaMin[] = []
): string[] {
  const tipo = campeonato?.tipo_competicao || "liga_corrida";
  const grupoDaEquipa = new Map(equipas.map((e) => [e.id, e.grupo_id ?? null]));

  if (tipo === "grupos_eliminatorias") {
    const porGrupo = new Map<string, string[]>();
    for (const row of classificacao) {
      const eq = row.equipa_id;
      if (!eq) continue;
      const g = (row.grupo_id ?? grupoDaEquipa.get(eq) ?? "sem-grupo") as string;
      (porGrupo.get(g) ?? porGrupo.set(g, []).get(g)!).push(eq);
    }
    const n = campeonato?.qualificados_por_grupo || 2;
    const grupos = Array.from(porGrupo.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    // Serpentina: 1ºs de cada grupo, depois 2ºs, etc.
    const apurados: string[] = [];
    for (let pos = 0; pos < n; pos++) {
      for (const [, lista] of grupos) {
        if (lista[pos]) apurados.push(lista[pos]);
      }
    }
    const size = potenciaDe2(apurados.length);
    return apurados.slice(0, Math.min(size, 32));
  }

  const ordenada = classificacao.map((t) => t.equipa_id).filter(Boolean) as string[];
  const size = potenciaDe2(ordenada.length);
  return ordenada.slice(0, Math.min(size, 32));
}

/** Confrontos da primeira fase eliminatória a partir dos apurados. */
export function gerarPrimeiraEliminatoria(
  campeonato: CampeonatoConfig,
  apurados: string[],
  startDate = hoje(),
  daysBetweenRounds = 7
): { matches: CalendarMatch[]; fase: string | null; error?: string } {
  if (apurados.length < 2) {
    return { matches: [], fase: null, error: "Equipas apuradas insuficientes." };
  }
  // A fase é sempre derivada do número de apurados para nunca colidir com
  // a constraint da base de dados nem com a árvore já existente.
  const fase = faseParaEquipas(apurados.length);
  return {
    fase,
    matches: generateFaseEliminatoria(
      emparelharPorSeed(apurados),
      fase,
      startDate,
      campeonato?.ida_e_volta !== false,
      daysBetweenRounds
    ),
  };
}
