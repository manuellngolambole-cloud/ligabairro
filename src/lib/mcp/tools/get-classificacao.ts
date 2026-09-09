import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { notAuthenticated, supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_classificacao",
  title: "Ver classificação",
  description: "Devolve a tabela classificativa de um campeonato (por grupo, quando aplicável).",
  inputSchema: {
    campeonato_id: z.string().uuid().describe("ID do campeonato."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ campeonato_id }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("classificacao")
      .select("equipa_id, nome, bairro, grupo_id, jogos, vitorias, empates, derrotas, golos_marcados, golos_sofridos, saldo_golos, pontos")
      .eq("campeonato_id", campeonato_id)
      .order("pontos", { ascending: false })
      .order("saldo_golos", { ascending: false })
      .order("golos_marcados", { ascending: false });
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { classificacao: data ?? [] },
    };
  },
});
