import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Loader2, UserPlus, Trash2, Crown, Shield } from "lucide-react";

type AdminRow = {
  id: string;
  user_id: string;
  tipo: "principal" | "auxiliar";
  created_at: string;
  profiles?: { nome: string | null; email: string | null } | null;
};

interface Props {
  campeonatoId: string;
}

export default function CampeonatoAdminsManager({ campeonatoId }: Props) {
  const { user, role } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");

  const { data: admins = [], isLoading } = useQuery({
    queryKey: ["campeonato_admins", campeonatoId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campeonato_admins" as any)
        .select("id, user_id, tipo, created_at")
        .eq("campeonato_id", campeonatoId)
        .order("tipo", { ascending: true });
      if (error) throw error;
      const rows = ((data ?? []) as unknown) as AdminRow[];
      // Hidratar com profiles
      const ids = rows.map(r => r.user_id);
      if (ids.length === 0) return rows;
      const { data: profs } = await supabase
        .from("profiles")
        .select("id, nome, email")
        .in("id", ids);
      const map = new Map((profs ?? []).map((p: any) => [p.id, p]));
      return rows.map(r => ({ ...r, profiles: map.get(r.user_id) ?? null }));
    },
  });

  const meRow = admins.find(a => a.user_id === user?.id);
  const isPrincipal = role === "superadmin" || meRow?.tipo === "principal";

  const addAdmin = useMutation({
    mutationFn: async (email: string) => {
      const { data: prof, error: pErr } = await supabase
        .from("profiles")
        .select("id, nome, email")
        .ilike("email", email.trim())
        .maybeSingle();
      if (pErr) throw pErr;
      if (!prof) throw new Error("Utilizador não encontrado. Peça-lhe para criar conta primeiro.");
      const { error } = await supabase
        .from("campeonato_admins" as any)
        .insert({ campeonato_id: campeonatoId, user_id: prof.id, tipo: "auxiliar" });
      if (error) throw error;
      // Garantir role admin_campeonato no user_roles
      await supabase.from("user_roles").upsert(
        { user_id: prof.id, role: "admin_campeonato" as any },
        { onConflict: "user_id,role" }
      );
      return prof;
    },
    onSuccess: (prof) => {
      toast({ title: `${prof.nome ?? prof.email} adicionado como auxiliar` });
      setEmail("");
      qc.invalidateQueries({ queryKey: ["campeonato_admins", campeonatoId] });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const removeAdmin = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("campeonato_admins" as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Administrador removido" });
      qc.invalidateQueries({ queryKey: ["campeonato_admins", campeonatoId] });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const transferPrincipal = useMutation({
    mutationFn: async (newPrincipalId: string) => {
      const { error } = await supabase
        .from("campeonato_admins" as any)
        .update({ tipo: "principal" })
        .eq("id", newPrincipalId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Administrador Principal alterado" });
      qc.invalidateQueries({ queryKey: ["campeonato_admins", campeonatoId] });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  return (
    <div className="stat-card">
      <h3 className="mb-1 font-heading text-lg font-bold text-foreground flex items-center gap-2">
        <Shield className="h-5 w-5" /> Administradores do Campeonato
      </h3>
      <p className="mb-4 text-sm text-muted-foreground">
        O Administrador Principal pode convidar auxiliares que ajudam a gerir o campeonato.
      </p>

      {isPrincipal && (
        <div className="mb-4 flex flex-col sm:flex-row gap-2">
          <Input
            type="email"
            placeholder="Email do utilizador a convidar"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1"
          />
          <Button
            onClick={() => addAdmin.mutate(email)}
            disabled={!email || addAdmin.isPending}
            className="gap-2"
          >
            {addAdmin.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            Adicionar Auxiliar
          </Button>
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">A carregar...</p>
      ) : admins.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum administrador.</p>
      ) : (
        <div className="space-y-2">
          {admins.map(a => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/50 px-4 py-3">
              <div className="flex items-center gap-3">
                {a.tipo === "principal" ? (
                  <Crown className="h-4 w-4 text-sport-gold" />
                ) : (
                  <Shield className="h-4 w-4 text-muted-foreground" />
                )}
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {a.profiles?.nome ?? "Utilizador"}
                    {a.user_id === user?.id && <span className="ml-2 text-xs text-muted-foreground">(eu)</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">{a.profiles?.email}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${a.tipo === "principal" ? "bg-sport-gold/20 text-sport-gold" : "bg-primary/10 text-primary"}`}>
                  {a.tipo === "principal" ? "Principal" : "Auxiliar"}
                </span>
              </div>
              {isPrincipal && a.user_id !== user?.id && (
                <div className="flex gap-1">
                  {a.tipo === "auxiliar" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (confirm(`Transferir Administrador Principal para ${a.profiles?.nome ?? "este utilizador"}? Você passará a Auxiliar.`)) {
                          transferPrincipal.mutate(a.id);
                        }
                      }}
                      title="Tornar Principal"
                    >
                      <Crown className="h-4 w-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => {
                      if (confirm("Remover este administrador?")) removeAdmin.mutate(a.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
