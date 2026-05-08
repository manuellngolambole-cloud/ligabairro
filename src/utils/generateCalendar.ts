export interface CalendarMatch {
  equipa_casa_id: string;
  equipa_fora_id: string;
  jornada: number;
  data: string; // YYYY-MM-DD
}

/**
 * Round-robin schedule generator.
 * - Generates ida e volta (home & away) by default.
 * - If `targetJornadas` is provided, the schedule is truncated or extended
 *   (cycled) to match that exact number of jornadas, redistributing dates.
 */
export function generateRoundRobin(
  teamIds: string[],
  startDate: string = new Date().toISOString().split("T")[0],
  daysBetweenRounds: number = 7,
  targetJornadas?: number
): CalendarMatch[] {
  const n = teamIds.length;
  if (n < 2) return [];

  const teams = [...teamIds];
  const hasBye = n % 2 !== 0;
  if (hasBye) teams.push("__BYE__");

  const totalTeams = teams.length;
  const baseRounds = totalTeams - 1;
  const matchesPerRound = totalTeams / 2;

  // Build base round-robin (single round)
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
      // Alternate home/away per round to balance fixtures
      if (round % 2 === 0) roundMatches.push({ home, away });
      else roundMatches.push({ home: away, away: home });
    }
    baseByRound.push(roundMatches);
    rotating.push(rotating.shift()!);
  }

  // Decide how many jornadas: default is ida e volta = 2 * baseRounds
  const totalJornadas = targetJornadas && targetJornadas > 0 ? targetJornadas : baseRounds * 2;

  const matches: CalendarMatch[] = [];
  const start = new Date(startDate);

  for (let j = 0; j < totalJornadas; j++) {
    const lap = Math.floor(j / baseRounds); // 0 = ida, 1 = volta, 2+ = repeat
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
