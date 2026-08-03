// Centraliza a distinção entre fase de liga/grupos e fase eliminatória.
// Todos os jogos vivem na mesma tabela `jogos`; apenas `fase_jogo` os distingue.

export const FASES_ELIMINATORIAS = ["32avos", "16avos", "oitavas", "quartos", "meias", "final"] as const;
export type FaseEliminatoria = (typeof FASES_ELIMINATORIAS)[number];

export const FASE_LABEL: Record<string, string> = {
  "32avos": "32 Avos de Final",
  "16avos": "16 Avos de Final",
  oitavas: "Oitavos de Final",
  quartos: "Quartos de Final",
  meias: "Meias-Finais",
  "3lugar": "3.º e 4.º Lugar",
  final: "Final",
  grupos: "Fase de Grupos",
  liga: "Fase de Liga",
};

export const isEliminatoria = (fase?: string | null): boolean =>
  !!fase && (FASES_ELIMINATORIAS as readonly string[]).includes(fase);

/** Jogos de liga/grupos: fase_jogo nulo, "liga" ou "grupos". */
export const isFaseLiga = (fase?: string | null): boolean => !isEliminatoria(fase);

export const jogosLiga = <T extends { fase_jogo?: string | null }>(jogos: T[]): T[] =>
  jogos.filter((j) => isFaseLiga(j.fase_jogo));

export const jogosEliminatoria = <T extends { fase_jogo?: string | null }>(jogos: T[]): T[] =>
  jogos.filter((j) => isEliminatoria(j.fase_jogo));

/** Etiqueta da fase de um jogo: "Jornada 5" ou "Quartos de Final". */
export const faseLabelJogo = (j: { fase_jogo?: string | null; jornada?: number | null }): string =>
  isEliminatoria(j.fase_jogo)
    ? FASE_LABEL[j.fase_jogo as string] ?? (j.fase_jogo as string)
    : `Jornada ${j.jornada ?? "-"}`;

export const proximaFase = (fase: string): FaseEliminatoria | null => {
  const i = (FASES_ELIMINATORIAS as readonly string[]).indexOf(fase);
  if (i === -1 || i === FASES_ELIMINATORIAS.length - 1) return null;
  return FASES_ELIMINATORIAS[i + 1];
};

/** Fase adequada para um dado número de equipas qualificadas. */
export const faseParaEquipas = (n: number): FaseEliminatoria => {
  if (n > 32) return "32avos";
  if (n > 16) return "16avos";
  if (n > 8) return "oitavas";
  if (n > 4) return "quartos";
  if (n > 2) return "meias";
  return "final";
};

/** A fase de liga/grupos está concluída? (existem jogos e todos finalizados) */
export const ligaConcluida = (jogos: { fase_jogo?: string | null; status?: string }[]): boolean => {
  const liga = jogosLiga(jogos);
  return liga.length > 0 && liga.every((j) => j.status === "finalizado");
};
