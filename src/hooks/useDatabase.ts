import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Campeonato = Database["public"]["Tables"]["campeonatos"]["Row"];
type CampeonatoInsert = Database["public"]["Tables"]["campeonatos"]["Insert"];
type CampeonatoUpdate = Database["public"]["Tables"]["campeonatos"]["Update"];
type Equipa = Database["public"]["Tables"]["equipas"]["Row"];
type EquipaInsert = Database["public"]["Tables"]["equipas"]["Insert"];
type EquipaUpdate = Database["public"]["Tables"]["equipas"]["Update"];
type Jogador = Database["public"]["Tables"]["jogadores"]["Row"];
type JogadorInsert = Database["public"]["Tables"]["jogadores"]["Insert"];

// ---- CAMPEONATOS ----
export const useCampeonatos = () =>
  useQuery({
    queryKey: ["campeonatos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("campeonatos_publicos").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Campeonato[];
    },
  });

export const useCampeonato = (id: string | undefined) =>
  useQuery({
    queryKey: ["campeonato", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("campeonatos_publicos").select("*").eq("id", id!).single();
      if (error) throw error;
      return data as unknown as Campeonato;
    },
  });

export const useCreateCampeonato = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (c: CampeonatoInsert) => {
      const { data, error } = await supabase.from("campeonatos").insert(c).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["campeonatos"] }),
  });
};

export const useUpdateCampeonato = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...update }: CampeonatoUpdate & { id: string }) => {
      const { data, error } = await supabase.from("campeonatos").update(update).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["campeonatos"] });
      qc.invalidateQueries({ queryKey: ["campeonato", vars.id] });
    },
  });
};

export const useDeleteCampeonato = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).rpc("eliminar_campeonato", { p_campeonato_id: id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries(),
  });
};

// ---- EQUIPAS ----
// As equipas pertencem ao sistema. A participação numa edição vive em
// `campeonato_equipas` (com o grupo dessa edição).
export const useEquipas = (campeonatoId?: string) =>
  useQuery({
    queryKey: ["equipas", campeonatoId],
    queryFn: async () => {
      if (!campeonatoId) {
        const { data, error } = await supabase.from("equipas").select("*").order("nome");
        if (error) throw error;
        return (data ?? []) as Equipa[];
      }
      const { data, error } = await supabase
        .from("campeonato_equipas")
        .select("grupo_id, equipa:equipas(*)")
        .eq("campeonato_id", campeonatoId);
      if (error) throw error;
      return (data ?? [])
        .filter((r: any) => r.equipa)
        .map((r: any) => ({ ...r.equipa, grupo_id: r.grupo_id, campeonato_id: campeonatoId }))
        .sort((a: any, b: any) => (a.nome ?? "").localeCompare(b.nome ?? "")) as Equipa[];
    },
  });


export const useEquipa = (id: string | undefined) =>
  useQuery({
    queryKey: ["equipa", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("equipas").select("*, campeonato:campeonatos_publicos(id, nome, bairro, epoca, cor_primaria)").eq("id", id!).single();
      if (error) throw error;
      return data as Equipa & { campeonato: any };
    },
  });

export const useCreateEquipa = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (e: EquipaInsert) => {
      const { data, error } = await supabase.from("equipas").insert(e).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["equipas"] }),
  });
};

export const useUpdateEquipa = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...update }: EquipaUpdate & { id: string }) => {
      const { data, error } = await supabase.from("equipas").update(update).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["equipas"] });
      qc.invalidateQueries({ queryKey: ["equipa", vars.id] });
    },
  });
};

export const useDeleteEquipa = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("equipas").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["equipas"] }),
  });
};

// ---- JOGADORES ----
export const useJogadores = (equipaId?: string) =>
  useQuery({
    queryKey: ["jogadores", equipaId],
    queryFn: async () => {
      let query = supabase.from("jogadores").select("*, equipas(nome, campeonato_id)").order("nome");
      if (equipaId) query = query.eq("equipa_id", equipaId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

export const useCreateJogador = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (j: JogadorInsert) => {
      const { data, error } = await supabase.from("jogadores").insert(j).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["jogadores"] }),
  });
};

export const useBulkCreateJogadores = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (jogadores: JogadorInsert[]) => {
      const { data, error } = await supabase.from("jogadores").insert(jogadores).select();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["jogadores"] }),
  });
};

export const useUpdateJogador = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...update }: { id: string; nome?: string; numero?: number; posicao?: string; equipa_id?: string; is_capitao?: boolean; foto_url?: string | null }) => {
      const { data, error } = await supabase.from("jogadores").update(update).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["jogadores"] }),
  });
};

export const useDeleteJogador = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("jogadores").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["jogadores"] }),
  });
};

// ---- JOGOS ----
export const useJogos = (campeonatoId?: string) =>
  useQuery({
    queryKey: ["jogos", campeonatoId],
    queryFn: async () => {
      let query = supabase.from("jogos").select(`
        *,
        equipa_casa:equipas!jogos_equipa_casa_id_fkey(nome),
        equipa_fora:equipas!jogos_equipa_fora_id_fkey(nome),
        arbitro:arbitros!jogos_arbitro_id_fkey(nome),
        campeonato:campeonatos!jogos_campeonato_id_fkey(id, nome, cor_primaria)
      `).order("data", { ascending: true });
      if (campeonatoId) query = query.eq("campeonato_id", campeonatoId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

export const useCreateJogo = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (j: Database["public"]["Tables"]["jogos"]["Insert"]) => {
      const { data, error } = await supabase.from("jogos").insert(j).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["jogos"] });
      qc.invalidateQueries({ queryKey: ["classificacao"] });
    },
  });
};

export const useBulkCreateJogos = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (jogos: Database["public"]["Tables"]["jogos"]["Insert"][]) => {
      const { data, error } = await supabase.from("jogos").insert(jogos).select();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["jogos"] });
      qc.invalidateQueries({ queryKey: ["classificacao"] });
    },
  });
};

export const useUpdateJogo = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...update }: { id: string } & Database["public"]["Tables"]["jogos"]["Update"]) => {
      const { data, error } = await supabase.from("jogos").update(update).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["jogos"] });
      qc.invalidateQueries({ queryKey: ["classificacao"] });
    },
  });
};

export const useDeleteJogo = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("jogos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["jogos"] });
      qc.invalidateQueries({ queryKey: ["classificacao"] });
    },
  });
};

// ---- CLASSIFICACAO ----
export const useClassificacao = (campeonatoId?: string) =>
  useQuery({
    queryKey: ["classificacao", campeonatoId],
    queryFn: async () => {
      let query = supabase.from("classificacao").select("*");
      if (campeonatoId) query = query.eq("campeonato_id", campeonatoId);
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []).sort((a: any, b: any) => {
        if (b.pontos !== a.pontos) return b.pontos - a.pontos;
        if (b.saldo_golos !== a.saldo_golos) return b.saldo_golos - a.saldo_golos;
        return b.golos_marcados - a.golos_marcados;
      });
    },
  });

// ---- PROFILES ----
export const useProfiles = () =>
  useQuery({
    queryKey: ["profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").order("nome");
      if (error) throw error;
      return data;
    },
  });

// ---- ADMINISTRADORES DE CAMPEONATO ----
export const useAdminsCampeonato = () =>
  useQuery({
    queryKey: ["admins_campeonato"],
    queryFn: async () => {
      const { data: admins, error } = await supabase
        .from("admins_campeonato")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = admins ?? [];
      const userIds = Array.from(new Set(rows.map((r: any) => r.user_id)));
      const campIds = Array.from(new Set(rows.map((r: any) => r.campeonato_id)));
      const [profilesRes, campsRes] = await Promise.all([
        userIds.length
          ? supabase.from("profiles").select("id, nome, email").in("id", userIds)
          : Promise.resolve({ data: [], error: null } as any),
        campIds.length
          ? supabase
              .from("campeonatos_publicos")
              .select("id, nome, epoca, logotipo_url, cor_primaria")
              .in("id", campIds)
          : Promise.resolve({ data: [], error: null } as any),
      ]);
      if (profilesRes.error) throw profilesRes.error;
      if (campsRes.error) throw campsRes.error;
      const pMap = new Map((profilesRes.data ?? []).map((p: any) => [p.id, p]));
      const cMap = new Map((campsRes.data ?? []).map((c: any) => [c.id, c]));
      return rows.map((r: any) => ({
        ...r,
        profiles: pMap.get(r.user_id) ?? null,
        campeonatos: cMap.get(r.campeonato_id) ?? null,
      }));
    },
  });


export const useCreateAdminCampeonato = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (d: { user_id: string; campeonato_id: string; tipo?: "principal" | "auxiliar" | "editor" | "arbitro" | "leitor" }) => {
      const { data, error } = await supabase
        .from("admins_campeonato")
        .insert({ user_id: d.user_id, campeonato_id: d.campeonato_id, tipo: d.tipo ?? "auxiliar" })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admins_campeonato"] }),
  });
};

export const useUpdateAdminCampeonato = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...update }: { id: string; tipo?: "principal" | "auxiliar" | "editor" | "arbitro" | "leitor"; campeonato_id?: string }) => {
      const { data, error } = await supabase.from("admins_campeonato").update(update).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admins_campeonato"] }),
  });
};

export const useDeleteAdminCampeonato = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("admins_campeonato").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admins_campeonato"] }),
  });
};

export const useLicencas = () =>
  useQuery({
    queryKey: ["licencas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("licencas").select("*");
      if (error) throw error;
      return data;
    },
  });


// ---- ARBITROS ----
export const useArbitros = (campeonatoId?: string) =>
  useQuery({
    queryKey: ["arbitros", campeonatoId ?? "all"],
    queryFn: async () => {
      let query = (supabase as any).from("arbitros_publicos").select("*").order("nome");
      if (campeonatoId) query = query.eq("edicao_id", campeonatoId);
      const { data, error } = await query;
      if (error) throw error;
      const rows = (data ?? []).map((row: any) => ({
        ...row,
        funcao: row.funcao_na_edicao ?? row.funcao,
      }));
      if (campeonatoId) return rows;

      const uniqueById = new Map<string, any>();
      rows.forEach((row: any) => {
        if (!uniqueById.has(row.id)) uniqueById.set(row.id, row);
      });
      return [...uniqueById.values()];
    },
  });

export const useArbitrosAdmin = () =>
  useQuery({
    queryKey: ["arbitros-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("arbitros")
        .select("*, campeonato:campeonatos!arbitros_campeonato_id_fkey(id, nome, epoca, logotipo_url, cor_primaria)")
        .order("nome");
      if (error) throw error;
      return data ?? [];
    },
  });


export const useCreateArbitro = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: Database["public"]["Tables"]["arbitros"]["Insert"]) => {
      const { data, error } = await supabase.from("arbitros").insert(a).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["arbitros"] });
      qc.invalidateQueries({ queryKey: ["arbitros-admin"] });
    },
  });
};

export const useUpdateArbitro = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...update }: { id: string } & Database["public"]["Tables"]["arbitros"]["Update"]) => {
      const { data, error } = await supabase.from("arbitros").update(update).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["arbitros"] });
      qc.invalidateQueries({ queryKey: ["arbitros-admin"] });
    },
  });
};

export const useDeleteArbitro = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("arbitros").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["arbitros"] });
      qc.invalidateQueries({ queryKey: ["arbitros-admin"] });
    },
  });
};

// ---- HISTORICO ----
export const useCreateHistorico = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (h: Database["public"]["Tables"]["historico_resultados"]["Insert"]) => {
      const { error } = await supabase.from("historico_resultados").insert(h);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["historico"] }),
  });
};
