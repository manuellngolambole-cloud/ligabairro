export interface CalendarMatch {
  equipa_casa_id: string;
  equipa_fora_id: string;
  jornada: number;
  data: string; // YYYY-MM-DD
  fase_jogo?: string | null;
  bracket_slot?: number | null;
}

/**
 * Round-robin schedule generator (Liga Corrida).
 * - Generates ida e volta (home & away) by default.
 * - If `targetJornadas` is provided, the schedule is truncated or extended
 *   (cycled) to match that exact number of jornadas, redistributing dates.
 */
export function generateRoundRobin(
  teamIds: string[],
  startDate: string = new Date().toISOString().split("T")[0],
  daysBetweenRounds: number = 7,
  targetJornadas?: number,
  idaEVolta: boolean = true
): CalendarMatch[] {
  const n = teamIds.length;
  if (n < 2) return [];

  const teams = [...teamIds];
  const hasBye = n % 2 !== 0;
  if (hasBye) teams.push("__BYE__");

  const totalTeams = teams.length;
  const baseRounds = totalTeams - 1;
  const matchesPerRound = totalTeams / 2;

  const baseByRound: { home: string; away: string }[][] = [];
  const fixed = teams[0];
  const rotating = teams.slice(1);

  for (let round = 0; round < baseRounds; round++) {
    const roundTeams = [fixed, ...rotating];
    const roundMatches: { home: string; away: string }[] = [];
    for (let i = 0; i < matchesPerRound; i++) {
      const home = roundTeams[i];
      const away = roundTeams[totalTeams - 1 - i];
      if (home === "__BYE__" || away === "__BYE__") continue;
      if (round % 2 === 0) roundMatches.push({ home, away });
      else roundMatches.push({ home: away, away: home });
    }
    baseByRound.push(roundMatches);
    rotating.push(rotating.shift()!);
  }

  const defaultJornadas = idaEVolta ? baseRounds * 2 : baseRounds;
  const totalJornadas = targetJornadas && targetJornadas > 0 ? targetJornadas : defaultJornadas;

  const matches: CalendarMatch[] = [];
  const start = new Date(startDate);

  for (let j = 0; j < totalJornadas; j++) {
    const lap = Math.floor(j / baseRounds);
    const roundIdx = j % baseRounds;
    const dateStr = new Date(start.getTime() + j * daysBetweenRounds * 86400000)
      .toISOString()
      .split("T")[0];
    for (const m of baseByRound[roundIdx]) {
      const swap = lap % 2 === 1;
      matches.push({
        equipa_casa_id: swap ? m.away : m.home,
        equipa_fora_id: swap ? m.home : m.away,
        jornada: j + 1,
        data: dateStr,
      });
    }
  }
  return matches;
}

/**
 * Round-robin per group. Each group plays its own round-robin.
 * All groups share the same jornadas (jornada 1 of group A and B happen on the same day).
 */
export function generateGrupos(
  groups: Record<string, string[]>,
  startDate: string = new Date().toISOString().split("T")[0],
  daysBetweenRounds: number = 7,
  idaEVolta: boolean = true
): CalendarMatch[] {
  const all: CalendarMatch[] = [];
  for (const teams of Object.values(groups)) {
    const rr = generateRoundRobin(teams, startDate, daysBetweenRounds, undefined, idaEVolta);
    for (const m of rr) all.push({ ...m, fase_jogo: "grupos" });
  }
  return all;
}

/**
 * Elimination bracket — single round (the configured starting phase).
 * Pairs teams (shuffled), assigns `bracket_slot` 1..N and `fase_jogo` = faseInicial.
 * Teams without opponent receive a BYE — no match created for them.
 */
export function generateEliminatoria(
  teamIds: string[],
  faseInicial: string,
  startDate: string = new Date().toISOString().split("T")[0]
): CalendarMatch[] {
  if (teamIds.length < 2) return [];
  // shuffle copy
  const shuffled = [...teamIds].sort(() => Math.random() - 0.5);
  // next power of 2
  const size = 2 ** Math.ceil(Math.log2(shuffled.length));
  while (shuffled.length < size) shuffled.push("__BYE__");

  const matches: CalendarMatch[] = [];
  let slot = 1;
  for (let i = 0; i < size; i += 2) {
    const home = shuffled[i];
    const away = shuffled[i + 1];
    if (home === "__BYE__" || away === "__BYE__") {
      slot++;
      continue;
    }
    matches.push({
      equipa_casa_id: home,
      equipa_fora_id: away,
      jornada: 1,
      data: startDate,
      fase_jogo: faseInicial,
      bracket_slot: slot++,
    });
  }
  return matches;
}
