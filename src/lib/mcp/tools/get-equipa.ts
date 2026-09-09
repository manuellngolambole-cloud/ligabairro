import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { notAuthenticated, supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_equipa",
  title: "Ver equipa",
  description: "Devolve o perfil de uma equipa e o seu plantel de jogadores.",
  inputSchema: {
    equipa_id: z.string().uuid().describe("ID da equipa."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ equipa_id }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);
    const [{ data: equipa, error: e1 }, { data: jogadores, error: e2 }] = await Promise.all([
      supabase.from("equipas").select("*").eq("id", equipa_id).maybeSingle(),
      supabase.from("jogadores").select("id, nome, numero, posicao").eq("equipa_id", equipa_id).order("numero"),
    ]);
    const error = e1 ?? e2;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!equipa) return { content: [{ type: "text", text: "Equipa não encontrada." }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify({ equipa, jogadores: jogadores ?? [] }) }],
      structuredContent: { equipa, jogadores: jogadores ?? [] },
    };
  },
});
