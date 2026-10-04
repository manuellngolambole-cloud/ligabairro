import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const sb = supabase as any;

/** Árbitros inscritos numa edição (Arbitragem do campeonato). */
export const useArbitragem = (campeonatoId?: string) =>
  useQuery({
    queryKey: ["campeonato_arbitros", campeonatoId],
    enabled: !!campeonatoId,
    queryFn: async () => {
      const { data, error } = await sb
        .from("campeonato_arbitros")
        .select("*, arbitro:arbitros(*)")
        .eq("campeonato_id", campeonatoId);
      if (error) throw error;
      return (data ?? []).sort((a: any, b: any) => (a.arbitro?.nome ?? "").localeCompare(b.arbitro?.nome ?? ""));
    },
  });

export const useInscreverArbitros = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ campeonato_id, arbitro_ids, funcao = null }: { campeonato_id: string; arbitro_ids: string[]; funcao?: string | null }) => {
      if (!arbitro_ids.length) return;
      const rows = arbitro_ids.map((arbitro_id) => ({ campeonato_id, arbitro_id, funcao }));
      const { error } = await sb.from("campeonato_arbitros").upsert(rows, { onConflict: "campeonato_id,arbitro_id" });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["campeonato_arbitros"] }); qc.invalidateQueries({ queryKey: ["arbitros"] }); },
  });
};

export const useAtualizarArbitragem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, funcao }: { id: string; funcao: string | null }) => {
      const { error } = await sb.from("campeonato_arbitros").update({ funcao }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["campeonato_arbitros"] }),
  });
};

export const useRemoverArbitragem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from("campeonato_arbitros").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["campeonato_arbitros"] }); qc.invalidateQueries({ queryKey: ["arbitros"] }); },
  });
};

/** Jogadores inscritos numa edição. */
export const useJogadoresInscritos = (campeonatoId?: string) =>
  useQuery({
    queryKey: ["campeonato_jogadores", campeonatoId],
    enabled: !!campeonatoId,
    queryFn: async () => {
      const { data, error } = await sb
        .from("campeonato_jogadores")
        .select("*, jogador:jogadores(*), equipa:equipas(id, nome, logotipo_url)")
        .eq("campeonato_id", campeonatoId);
      if (error) throw error;
      return (data ?? []).sort((a: any, b: any) => (a.jogador?.nome ?? "").localeCompare(b.jogador?.nome ?? ""));
    },
  });

export const useInscreverJogadores = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ campeonato_id, jogadores }: { campeonato_id: string; jogadores: { id: string; equipa_id: string }[] }) => {
      if (!jogadores.length) return;
      const rows = jogadores.map((j) => ({ campeonato_id, jogador_id: j.id, equipa_id: j.equipa_id }));
      const { error } = await sb.from("campeonato_jogadores").upsert(rows, { onConflict: "campeonato_id,jogador_id" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["campeonato_jogadores"] }),
  });
};

export const useRemoverJogadorInscrito = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from("campeonato_jogadores").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["campeonato_jogadores"] }),
  });
};
