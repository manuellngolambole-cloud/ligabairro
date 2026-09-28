import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface GoloInput {
  jogador_id: string | null; // null permitido para autogolo sem marcador identificado
  equipa_id: string;
  minuto?: number | null;
  tipo: "normal" | "autogolo" | "penalti";
}
export interface CartaoInput {
  jogador_id: string;
  equipa_id: string;
  tipo: "amarelo" | "vermelho";
  minuto?: number | null;
}

export const useGolosByJogo = (jogoId?: string) =>
  useQuery({
    queryKey: ["golos", jogoId],
    enabled: !!jogoId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("golos")
        .select("*, jogadores(nome, numero), equipas(nome)")
        .eq("jogo_id", jogoId)
        .order("minuto", { ascending: true });
      if (error) throw error;
      return data as any[];
    },
  });

export const useCartoesByJogo = (jogoId?: string) =>
  useQuery({
    queryKey: ["cartoes", jogoId],
    enabled: !!jogoId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("cartoes")
        .select("*, jogadores(nome, numero), equipas(nome)")
        .eq("jogo_id", jogoId)
        .order("minuto", { ascending: true });
      if (error) throw error;
      return data as any[];
    },
  });

export const useArtilharia = (campeonatoId?: string) =>
  useQuery({
    queryKey: ["artilharia", campeonatoId],
    enabled: !!campeonatoId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("artilharia")
        .select("*")
        .eq("campeonato_id", campeonatoId)
        .order("golos", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

export const useCartoesByCampeonato = (campeonatoId?: string) =>
  useQuery({
    queryKey: ["cartoes-camp", campeonatoId],
    enabled: !!campeonatoId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("cartoes")
        .select("*, jogadores(nome, numero), equipas(nome), jogos(jornada, data)")
        .eq("campeonato_id", campeonatoId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

export const useSuspensoes = (campeonatoId?: string) =>
  useQuery({
    queryKey: ["suspensoes", campeonatoId],
    enabled: !!campeonatoId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("suspensoes")
        .select("*, jogadores(nome, numero, equipas(nome))")
        .eq("campeonato_id", campeonatoId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

export const useRegistarResultado = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      jogo_id: string;
      arbitro_id: string;
      resultado_casa: number;
      resultado_fora: number;
      golos: GoloInput[];
      cartoes: CartaoInput[];
    }) => {
      // Defesa adicional no cliente: a função de autorização no banco decide
      // se o utilizador autenticado pode registar resultados neste campeonato.
      const { data: jogo, error: jogoError } = await (supabase as any)
        .from("jogos")
        .select("campeonato_id")
        .eq("id", params.jogo_id)
        .single();
      if (jogoError) throw jogoError;

      const { data: podeRegistar, error: permissaoError } = await (supabase as any).rpc(
        "pode_registar_resultado",
        {
          _campeonato_id: jogo.campeonato_id,
          _user_id: (await supabase.auth.getUser()).data.user?.id,
        }
      );
      if (permissaoError) throw permissaoError;
      if (!podeRegistar) {
        throw new Error("Não tem permissão para registar resultados neste campeonato.");
      }

      const { error } = await (supabase as any).rpc("registar_resultado_jogo", {
        p_jogo_id: params.jogo_id,
        p_arbitro_id: params.arbitro_id,
        p_resultado_casa: params.resultado_casa,
        p_resultado_fora: params.resultado_fora,
        p_golos: params.golos,
        p_cartoes: params.cartoes,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["jogos"] });
      qc.invalidateQueries({ queryKey: ["golos"] });
      qc.invalidateQueries({ queryKey: ["cartoes"] });
      qc.invalidateQueries({ queryKey: ["cartoes-camp"] });
      qc.invalidateQueries({ queryKey: ["artilharia"] });
      qc.invalidateQueries({ queryKey: ["classificacao"] });
      qc.invalidateQueries({ queryKey: ["suspensoes"] });
    },
  });
};
