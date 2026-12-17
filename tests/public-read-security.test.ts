import { describe, expect, it } from "bun:test";
import { createClient } from "@supabase/supabase-js";

const projectUrl = process.env.VITE_SUPABASE_URL;
const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!projectUrl || !publishableKey) {
  throw new Error("Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to run public-read checks.");
}

const supabase = createClient<any>(projectUrl, publishableKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function rows(table: string, selection: string, filters?: (query: any) => any) {
  let query = supabase.from(table).select(selection);
  if (filters) query = filters(query);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

describe("public read access", () => {
  it("keeps creator identifiers off the public championship catalogue", async () => {
    const raw = await rows("campeonatos", "id");
    const catalogue = await rows("campeonatos_publicos", "*");

    expect(raw).toEqual([]);
    expect(catalogue.length).toBeGreaterThan(0);
    expect(catalogue.every((record: Record<string, unknown>) => !("created_by" in record))).toBe(true);
  });

  it("shows only teams registered in an edition", async () => {
    const [teams, registrations, standings] = await Promise.all([
      rows("equipas", "id"),
      rows("campeonato_equipas", "equipa_id"),
      rows("classificacao", "equipa_id"),
    ]);
    const registeredTeamIds = new Set(registrations.map((row: { equipa_id: string }) => row.equipa_id));

    expect(teams.length).toBeGreaterThan(0);
    expect(teams.every((team: { id: string }) => registeredTeamIds.has(team.id))).toBe(true);
    expect(standings.every((row: { equipa_id: string }) => registeredTeamIds.has(row.equipa_id))).toBe(true);
  });

  it("shows only players registered in an edition", async () => {
    const [players, registrations, scorers] = await Promise.all([
      rows("jogadores", "id,equipa_id"),
      rows("campeonato_jogadores", "jogador_id,equipa_id"),
      rows("artilharia", "jogador_id"),
    ]);
    const registeredPlayerIds = new Set(registrations.map((row: { jogador_id: string }) => row.jogador_id));

    expect(players.length).toBeGreaterThan(0);
    expect(players.every((player: { id: string }) => registeredPlayerIds.has(player.id))).toBe(true);
    expect(scorers.every((row: { jogador_id: string }) => registeredPlayerIds.has(row.jogador_id))).toBe(true);
  });

  it("shows goals only for matches with a final result", async () => {
    const [goals, completedMatches] = await Promise.all([
      rows("golos", "jogo_id,campeonato_id"),
      rows("jogos", "id,campeonato_id", (query) => query.eq("status", "finalizado")),
    ]);
    const completedById = new Map(completedMatches.map((match: { id: string; campeonato_id: string }) => [match.id, match.campeonato_id]));

    expect(goals.every((goal: { jogo_id: string; campeonato_id: string }) => completedById.get(goal.jogo_id) === goal.campeonato_id)).toBe(true);
  });

  it("shows cards only for matches with a final result", async () => {
    const [cards, completedMatches] = await Promise.all([
      rows("cartoes", "jogo_id,campeonato_id"),
      rows("jogos", "id,campeonato_id", (query) => query.eq("status", "finalizado")),
    ]);
    const completedById = new Map(completedMatches.map((match: { id: string; campeonato_id: string }) => [match.id, match.campeonato_id]));

    expect(cards.every((card: { jogo_id: string; campeonato_id: string }) => completedById.get(card.jogo_id) === card.campeonato_id)).toBe(true);
  });

  it("shows only active suspensions for registered players", async () => {
    const [suspensions, registrations] = await Promise.all([
      rows("suspensoes", "jogador_id,campeonato_id,ativa"),
      rows("campeonato_jogadores", "jogador_id,campeonato_id"),
    ]);
    const registered = new Set(registrations.map((row: { jogador_id: string; campeonato_id: string }) => `${row.jogador_id}:${row.campeonato_id}`));

    expect(suspensions.every((suspension: { jogador_id: string; campeonato_id: string; ativa: boolean }) =>
      suspension.ativa && registered.has(`${suspension.jogador_id}:${suspension.campeonato_id}`),
    )).toBe(true);
  });
});