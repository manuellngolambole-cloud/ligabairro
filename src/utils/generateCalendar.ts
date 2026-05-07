export interface CalendarMatch {
  equipa_casa_id: string;
  equipa_fora_id: string;
  jornada: number;
  data: string; // YYYY-MM-DD
}

/**
 * Round-robin tournament schedule generator.
 * Generates home-and-away matches for all teams.
 */
export function generateRoundRobin(
  teamIds: string[],
  startDate: string = new Date().toISOString().split("T")[0],
  daysBetweenRounds: number = 7
): CalendarMatch[] {
  const n = teamIds.length;
  if (n < 2) return [];

  const teams = [...teamIds];
  // If odd number, add a "bye" placeholder
  const hasBye = n % 2 !== 0;
  if (hasBye) teams.push("__BYE__");

  const totalTeams = teams.length;
  const rounds = totalTeams - 1;
  const matchesPerRound = totalTeams / 2;
  const matches: CalendarMatch[] = [];

  const fixed = teams[0];
  const rotating = teams.slice(1);

  let currentDate = new Date(startDate);

  for (let round = 0; round < rounds; round++) {
    const jornada = round + 1;
    const dateStr = currentDate.toISOString().split("T")[0];

    const roundTeams = [fixed, ...rotating];

    for (let i = 0; i < matchesPerRound; i++) {
      const home = roundTeams[i];
      const away = roundTeams[totalTeams - 1 - i];

      if (home === "__BYE__" || away === "__BYE__") continue;

      matches.push({
        equipa_casa_id: home,
        equipa_fora_id: away,
        jornada,
        data: dateStr,
      });
    }

    // Rotate: move last to second position
    rotating.push(rotating.shift()!);
    currentDate.setDate(currentDate.getDate() + daysBetweenRounds);
  }

  // Second leg (reversed home/away)
  const firstLegCount = matches.length;
  const secondLegStart = new Date(currentDate);
  for (let i = 0; i < firstLegCount; i++) {
    const m = matches[i];
    const roundIndex = Math.floor(i / matchesPerRound);
    const newDate = new Date(secondLegStart);
    newDate.setDate(newDate.getDate() + roundIndex * daysBetweenRounds);

    matches.push({
      equipa_casa_id: m.equipa_fora_id,
      equipa_fora_id: m.equipa_casa_id,
      jornada: m.jornada + rounds,
      data: newDate.toISOString().split("T")[0],
    });
  }

  return matches;
}
