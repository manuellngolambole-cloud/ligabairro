import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { notAuthenticated, supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_campeonatos",
  title: "Listar campeonatos",
  description: "Lista os campeonatos da Liga Bairro (nome, bairro, época, formato e estado).",
  inputSchema: {
    procura: z.string().trim().optional().describe("Filtrar por nome ou bairro."),
    limite: z.number().int().min(1).max(50).optional().describe("Máximo de campeonatos (padrão 20)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ procura, limite }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("campeonatos_publicos")
      .select("id, nome, bairro, epoca, edicao, estado, tipo_competicao, organizador")
      .order("created_at", { ascending: false })
      .limit(limite ?? 20);
    if (procura) query = query.or(`nome.ilike.%${procura}%,bairro.ilike.%${procura}%`);
    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { campeonatos: data ?? [] },
    };
  },
});
