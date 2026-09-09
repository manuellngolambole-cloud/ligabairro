import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { notAuthenticated, supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_jogos",
  title: "Listar jogos",
  description: "Lista os jogos de um campeonato, com equipas, data, jornada, fase e resultado.",
  inputSchema: {
    campeonato_id: z.string().uuid().describe("ID do campeonato."),
    estado: z.enum(["agendado", "finalizado", "todos"]).optional().describe("Filtrar por estado (padrão: todos)."),
    jornada: z.number().int().min(1).optional().describe("Filtrar por jornada."),
    limite: z.number().int().min(1).max(200).optional().describe("Máximo de jogos (padrão 50)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ campeonato_id, estado, jornada, limite }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("jogos")
      .select(
        "id, data, hora, jornada, fase_jogo, campo, status, resultado_casa, resultado_fora, penaltis_casa, penaltis_fora, casa:equipas!jogos_equipa_casa_id_fkey(id,nome), fora:equipas!jogos_equipa_fora_id_fkey(id,nome)"
      )
      .eq("campeonato_id", campeonato_id)
      .order("data", { ascending: true })
      .limit(limite ?? 50);
    if (jornada) query = query.eq("jornada", jornada);
    if (estado && estado !== "todos") query = query.eq("status", estado);
    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { jogos: data ?? [] },
    };
  },
});
