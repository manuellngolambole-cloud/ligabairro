import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { notAuthenticated, supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_artilharia",
  title: "Ver artilharia",
  description: "Devolve os melhores marcadores de um campeonato, ordenados por golos.",
  inputSchema: {
    campeonato_id: z.string().uuid().describe("ID do campeonato."),
    limite: z.number().int().min(1).max(100).optional().describe("Máximo de jogadores (padrão 20)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ campeonato_id, limite }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("artilharia")
      .select("jogador_id, jogador_nome, numero, equipa_id, equipa_nome, golos")
      .eq("campeonato_id", campeonato_id)
      .order("golos", { ascending: false })
      .limit(limite ?? 20);
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { artilharia: data ?? [] },
    };
  },
});
