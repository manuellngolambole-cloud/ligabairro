import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, UserPlus, Trash2, Crown, Shield, Pencil, Whistle, Eye } from "lucide-react";

type AdminTipo = "principal" | "auxiliar" | "editor" | "arbitro" | "leitor";

type AdminRow = {
  id: string;
  user_id: string;
  tipo: AdminTipo;
  created_at: string;
  profiles?: { nome: string | null; email: string | null } | null;
};

interface Props {
  campeonatoId: string;
}

const TIPO_LABEL: Record<AdminTipo, string> = {
  principal: "Principal",
  auxiliar: "Auxiliar",
  editor: "Editor",
  arbitro: "Árbitro",
  leitor: "Leitor",
};

const TIPO_DESC: Record<AdminTipo, string> = {
  principal: "Controlo total do campeonato",
  auxiliar: "Ajuda na gestão geral",
  editor: "Jogos, jogadores e resultados",
  arbitro: "Apenas registar resultados",
  leitor: "Apenas visualização",
};

function TipoIcon({ tipo, className }: { tipo: AdminTipo; className?: string }) {
  switch (tipo) {
    case "principal": return <Crown className={className ?? "h-4 w-4 text-sport-gold"} />;
    case "auxiliar": return <Shield className={className ?? "h-4 w-4 text-primary"} />;
    case "editor": return <Pencil className={className ?? "h-4 w-4 text-accent"} />;
    case "arbitro": return <Whistle className={className ?? "h-4 w-4 text-muted-foreground"} />;
    case "leitor": return <Eye className={className ?? "h-4 w-4 text-muted-foreground"} />;
  }
}

export default function CampeonatoAdminsManager({ campeonatoId }: Props) {
  const { user, role } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [novoTipo, setNovoTipo] = useState<AdminTipo>("auxiliar");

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
    mutationFn: async ({ email, tipo }: { email: string; tipo: AdminTipo }) => {
      const { data: prof, error: pErr } = await supabase
        .from("profiles")
        .select("id, nome, email")
        .ilike("email", email.trim())
        .maybeSingle();
      if (pErr) throw pErr;
      if (!prof) throw new Error("Utilizador não encontrado. Peça-lhe para criar conta primeiro.");
      const { error } = await supabase
        .from("campeonato_admins" as any)
        .insert({ campeonato_id: campeonatoId, user_id: prof.id, tipo });
      if (error) throw error;
      await supabase.from("user_roles").upsert(
        { user_id: prof.id, role: "admin_campeonato" as any },
        { onConflict: "user_id,role" }
      );
      return { prof, tipo };
    },
    onSuccess: ({ prof, tipo }) => {
      toast({ title: `${prof.nome ?? prof.email} adicionado como ${TIPO_LABEL[tipo]}` });
      setEmail("");
      qc.invalidateQueries({ queryKey: ["campeonato_admins", campeonatoId] });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const updateTipo = useMutation({
    mutationFn: async ({ id, tipo }: { id: string; tipo: AdminTipo }) => {
      const { error } = await supabase.from("campeonato_admins" as any).update({ tipo }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Papel atualizado" });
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

  const tiposConvidaveis: AdminTipo[] = ["auxiliar", "editor", "arbitro", "leitor"];
  const tiposEditaveis: AdminTipo[] = ["principal", "auxiliar", "editor", "arbitro", "leitor"];

  return (
    <div className="stat-card">
      <h3 className="mb-1 font-heading text-lg font-bold text-foreground flex items-center gap-2">
        <Shield className="h-5 w-5" /> Administradores do Campeonato
      </h3>
      <p className="mb-4 text-sm text-muted-foreground">
        Cada papel tem permissões diferentes. Apenas o Principal pode adicionar ou alterar papéis.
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
          <Select value={novoTipo} onValueChange={(v) => setNovoTipo(v as AdminTipo)}>
            <SelectTrigger className="sm:w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {tiposConvidaveis.map(t => (
                <SelectItem key={t} value={t}>
                  <div className="flex flex-col">
                    <span className="font-medium">{TIPO_LABEL[t]}</span>
                    <span className="text-xs text-muted-foreground">{TIPO_DESC[t]}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            onClick={() => addAdmin.mutate({ email, tipo: novoTipo })}
            disabled={!email || addAdmin.isPending}
            className="gap-2"
          >
            {addAdmin.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            Adicionar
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
                <TipoIcon tipo={a.tipo} />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {a.profiles?.nome ?? "Utilizador"}
                    {a.user_id === user?.id && <span className="ml-2 text-xs text-muted-foreground">(eu)</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">{a.profiles?.email}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  a.tipo === "principal" ? "bg-sport-gold/20 text-sport-gold" :
                  a.tipo === "auxiliar" ? "bg-primary/10 text-primary" :
                  a.tipo === "editor" ? "bg-accent/10 text-accent" :
                  "bg-muted text-muted-foreground"
                }`}>
                  {TIPO_LABEL[a.tipo]}
                </span>
              </div>
              {isPrincipal && a.user_id !== user?.id && (
                <div className="flex items-center gap-1">
                  <Select
                    value={a.tipo}
                    onValueChange={(v) => {
                      const novo = v as AdminTipo;
                      if (novo === a.tipo) return;
                      if (novo === "principal" && !confirm(`Transferir Administrador Principal para ${a.profiles?.nome ?? "este utilizador"}? Você passará a Auxiliar.`)) return;
                      updateTipo.mutate({ id: a.id, tipo: novo });
                    }}
                  >
                    <SelectTrigger className="h-8 w-[130px] text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {tiposEditaveis.map(t => (
                        <SelectItem key={t} value={t}>{TIPO_LABEL[t]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
