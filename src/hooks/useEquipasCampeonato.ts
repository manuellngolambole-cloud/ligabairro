import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Todas as equipas do sistema (independentes de qualquer edição). */
export const useEquipasGlobais = () =>
  useQuery({
    queryKey: ["equipas", "globais"],
    queryFn: async () => {
      const { data, error } = await supabase.from("equipas").select("*").order("nome");
      if (error) throw error;
      return data ?? [];
    },
  });

/** Inscrições (equipa <-> edição do campeonato). */
export const useInscricoes = (campeonatoId?: string) =>
  useQuery({
    queryKey: ["campeonato_equipas", campeonatoId],
    enabled: !!campeonatoId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campeonato_equipas")
        .select("*, equipa:equipas(*)")
        .eq("campeonato_id", campeonatoId!);
      if (error) throw error;
      return (data ?? []).sort((a: any, b: any) =>
        (a.equipa?.nome ?? "").localeCompare(b.equipa?.nome ?? "")
      );
    },
  });

const invalidate = (qc: ReturnType<typeof useQueryClient>, campeonatoId?: string) => {
  qc.invalidateQueries({ queryKey: ["campeonato_equipas"] });
  qc.invalidateQueries({ queryKey: ["equipas"] });
  qc.invalidateQueries({ queryKey: ["classificacao"] });
  if (campeonatoId) qc.invalidateQueries({ queryKey: ["classificacao", campeonatoId] });
};

/** Inscreve uma ou mais equipas numa edição. */
export const useInscreverEquipas = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      campeonato_id,
      equipa_ids,
      grupo_id = null,
    }: {
      campeonato_id: string;
      equipa_ids: string[];
      grupo_id?: string | null;
    }) => {
      if (!equipa_ids.length) return [];
      const rows = equipa_ids.map((equipa_id) => ({ campeonato_id, equipa_id, grupo_id }));
      const { data, error } = await supabase
        .from("campeonato_equipas")
        .upsert(rows, { onConflict: "campeonato_id,equipa_id" })
        .select();
      if (error) throw error;
      return data;
    },
    onSuccess: (_d, v) => invalidate(qc, v.campeonato_id),
  });
};

/** Remove a equipa da edição (a equipa continua a existir no sistema). */
export const useRemoverInscricao = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string; campeonato_id?: string }) => {
      const { error } = await supabase.from("campeonato_equipas").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => invalidate(qc, v.campeonato_id),
  });
};

/** Define o grupo da equipa nessa edição. */
export const useDefinirGrupoInscricao = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, grupo_id }: { id: string; grupo_id: string | null; campeonato_id?: string }) => {
      const { error } = await supabase.from("campeonato_equipas").update({ grupo_id }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => invalidate(qc, v.campeonato_id),
  });
};
