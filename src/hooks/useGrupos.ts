import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const useGrupos = (campeonatoId?: string) =>
  useQuery({
    queryKey: ["grupos", campeonatoId],
    enabled: !!campeonatoId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("grupos")
        .select("*")
        .eq("campeonato_id", campeonatoId!)
        .order("ordem");
      if (error) throw error;
      return data;
    },
  });

export const useCreateGrupos = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rows: { campeonato_id: string; nome: string; ordem: number }[]) => {
      if (!rows.length) return [];
      const { data, error } = await supabase.from("grupos").insert(rows).select();
      if (error) throw error;
      return data;
    },
    onSuccess: (_d, vars) => {
      const camp = vars[0]?.campeonato_id;
      if (camp) qc.invalidateQueries({ queryKey: ["grupos", camp] });
    },
  });
};
