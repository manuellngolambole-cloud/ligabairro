import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Plus, Loader2, Crown, Shield, Users, User } from "lucide-react";
import { useCampeonatos } from "@/hooks/useDatabase";

interface Licenca {
  id: string;
  campeonato_id: string;
  user_id: string;
  data_inicio: string;
  data_fim: string;
  status: string;
  plano: string;
  max_admins: number;
  max_equipas: number;
}

interface AdminRow {
  id: string;
  user_id: string;
  tipo: string;
  profiles?: { nome?: string | null; email?: string | null } | null;
}

interface CampSummary {
  admins: AdminRow[];
  equipas: number;
  jogadores: number;
  arbitros: number;
  principal: AdminRow | null;
}

const PLANOS: Record<string, { admins: number; equipas: number; label: string }> = {
  basico: { admins: 2, equipas: 12, label: "Básico" },
  standard: { admins: 4, equipas: 20, label: "Standard" },
  premium: { admins: 10, equipas: 32, label: "Premium" },
};

const TIPO_LABEL: Record<string, string> = {
  principal: "Admin Principal",
  auxiliar: "Admin Auxiliar",
  editor: "Editor",
  arbitro: "Árbitro",
  leitor: "Leitor",
};

const LicencaManager = () => {
  const { toast } = useToast();
  const { data: campeonatos = [] } = useCampeonatos();

  const [licencas, setLicencas] = useState<Licenca[]>([]);
  const [loading, setLoading] = useState(false);

  const [campeonatoId, setCampeonatoId] = useState("");
  const [summary, setSummary] = useState<CampSummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [titularId, setTitularId] = useState("");

  const [dataInicio, setDataInicio] = useState(new Date().toISOString().slice(0, 10));
  const [dataFim, setDataFim] = useState(
    new Date(Date.now() + 1000 * 60 * 60 * 24 * 365).toISOString().slice(0, 10)
  );
  const [plano, setPlano] = useState<"basico" | "standard" | "premium">("standard");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("licencas" as any)
      .select("*")
      .order("created_at", { ascending: false });
    setLicencas((data as any) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // Load campeonato summary when selection changes
  useEffect(() => {
    if (!campeonatoId) {
      setSummary(null);
      setTitularId("");
      return;
    }
    let cancelled = false;
    (async () => {
      setLoadingSummary(true);
      const [adminsRes, equipasRes, jogadoresRes, arbitrosRes] = await Promise.all([
        supabase
          .from("admins_campeonato")
          .select("id, user_id, tipo, profiles:user_id(nome, email)")
          .eq("campeonato_id", campeonatoId),
        supabase.from("equipas").select("id", { count: "exact", head: true }).eq("campeonato_id", campeonatoId),
        supabase.from("jogadores").select("id, equipas!inner(campeonato_id)", { count: "exact", head: true })
          .eq("equipas.campeonato_id", campeonatoId),
        supabase.from("arbitros").select("id", { count: "exact", head: true }),
      ]);
      if (cancelled) return;
      const admins = (adminsRes.data as any as AdminRow[]) ?? [];
      const principal = admins.find(a => a.tipo === "principal") ?? null;
      setSummary({
        admins,
        equipas: equipasRes.count ?? 0,
        jogadores: jogadoresRes.count ?? 0,
        arbitros: arbitrosRes.count ?? 0,
        principal,
      });
      setTitularId(principal?.user_id ?? admins[0]?.user_id ?? "");
      setLoadingSummary(false);
    })();
    return () => { cancelled = true; };
  }, [campeonatoId]);

  const campeonato = useMemo(
    () => (campeonatos as any[]).find(c => c.id === campeonatoId),
    [campeonatos, campeonatoId]
  );

  const handleCreate = async () => {
    if (!campeonatoId) {
      toast({ title: "Selecione um campeonato", variant: "destructive" });
      return;
    }
    if (!titularId) {
      toast({ title: "Selecione o titular da licença", variant: "destructive" });
      return;
    }
    setSaving(true);
    const limits = PLANOS[plano];
    const { error } = await supabase.from("licencas" as any).insert({
      campeonato_id: campeonatoId,
      user_id: titularId,
      data_inicio: dataInicio,
      data_fim: dataFim,
      plano,
      status: "ativa",
      max_admins: limits.admins,
      max_equipas: limits.equipas,
    } as any);
    setSaving(false);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Licença criada" });
    setCampeonatoId(""); setTitularId(""); setSummary(null);
    load();
  };

  const handleStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("licencas" as any).update({ status } as any).eq("id", id);
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remover licença?")) return;
    const { error } = await supabase.from("licencas" as any).delete().eq("id", id);
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else load();
  };

  const nomeCampeonato = (cid: string) =>
    (campeonatos.find((c: any) => c.id === cid) as any)?.nome ?? cid.slice(0, 8);

  const nomeTitular = (uid: string) => {
    if (!summary) return uid.slice(0, 8);
    const a = summary.admins.find(a => a.user_id === uid);
    return a?.profiles?.nome || a?.profiles?.email || uid.slice(0, 8);
  };

  return (
    <div className="space-y-6">
      <div className="stat-card">
        <h3 className="mb-4 font-heading text-lg font-bold text-foreground flex items-center gap-2">
          <Plus className="h-5 w-5" /> Nova Licença
        </h3>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* LEFT: campeonato + summary */}
          <div className="space-y-3">
            <div>
              <Label>Campeonato</Label>
              <Select value={campeonatoId} onValueChange={setCampeonatoId}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Selecionar campeonato" /></SelectTrigger>
                <SelectContent>
                  {campeonatos.map((c: any) => (
                    <SelectItem key={c.id} value={c.id}>{c.nome}{c.epoca ? ` — ${c.epoca}` : ""}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {campeonatoId && (
              <div className="rounded-lg border border-border bg-muted/40 p-4">
                {loadingSummary || !summary ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> A carregar resumo…
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      {campeonato?.logotipo_url ? (
                        <img src={campeonato.logotipo_url} alt="" className="h-12 w-12 rounded-md object-cover" />
                      ) : (
                        <div className="h-12 w-12 rounded-md bg-primary/10 flex items-center justify-center">
                          <Shield className="h-6 w-6 text-primary" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-heading text-base font-bold truncate">{campeonato?.nome}</p>
                        <p className="text-xs text-muted-foreground">
                          Temporada: {campeonato?.epoca ?? "—"}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase text-muted-foreground flex items-center gap-1">
                        <Crown className="h-3 w-3" /> Admin Principal
                      </p>
                      <p className="text-sm">
                        {summary.principal
                          ? (summary.principal.profiles?.nome || summary.principal.profiles?.email || "—")
                          : <span className="text-muted-foreground">Nenhum</span>}
                      </p>
                    </div>

                    {summary.admins.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase text-muted-foreground flex items-center gap-1">
                          <Users className="h-3 w-3" /> Administradores
                        </p>
                        <ul className="text-sm space-y-0.5">
                          {summary.admins.map(a => (
                            <li key={a.id} className="flex items-center justify-between">
                              <span className="truncate">
                                • {a.profiles?.nome || a.profiles?.email || a.user_id.slice(0, 8)}
                              </span>
                              <span className="text-xs text-muted-foreground ml-2">{TIPO_LABEL[a.tipo] ?? a.tipo}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
                      <div><p className="text-xs text-muted-foreground">Equipas</p><p className="font-bold">{summary.equipas}</p></div>
                      <div><p className="text-xs text-muted-foreground">Jogadores</p><p className="font-bold">{summary.jogadores}</p></div>
                      <div><p className="text-xs text-muted-foreground">Árbitros</p><p className="font-bold">{summary.arbitros}</p></div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT: config */}
          <div className="space-y-3">
            <div>
              <Label className="flex items-center gap-1"><User className="h-3 w-3" /> Titular da licença</Label>
              <Select value={titularId} onValueChange={setTitularId} disabled={!summary || summary.admins.length === 0}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder={
                    !campeonatoId ? "Selecione primeiro o campeonato" :
                    summary && summary.admins.length === 0 ? "Sem administradores atribuídos" :
                    "Selecionar titular"
                  } />
                </SelectTrigger>
                <SelectContent>
                  {summary?.admins.map(a => (
                    <SelectItem key={a.user_id} value={a.user_id}>
                      {(a.profiles?.nome || a.profiles?.email || a.user_id.slice(0, 8))} — {TIPO_LABEL[a.tipo] ?? a.tipo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-muted-foreground">
                Por defeito, o Admin Principal do campeonato.
              </p>
            </div>

            <div>
              <Label>Plano</Label>
              <Select value={plano} onValueChange={(v: any) => setPlano(v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PLANOS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v.label} — {v.admins} admins • {v.equipas} equipas
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Data de início</Label>
                <Input className="mt-1" type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)} />
              </div>
              <div>
                <Label>Data de fim</Label>
                <Input className="mt-1" type="date" value={dataFim} onChange={e => setDataFim(e.target.value)} />
              </div>
            </div>

            <Button onClick={handleCreate} disabled={saving || !campeonatoId || !titularId} className="w-full gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Criar Licença
            </Button>
          </div>
        </div>
      </div>

      <div className="stat-card">
        <h3 className="mb-4 font-heading text-lg font-bold text-foreground">Licenças</h3>
        {loading ? <p className="text-sm text-muted-foreground">A carregar...</p> :
          licencas.length === 0 ? <p className="text-sm text-muted-foreground">Sem licenças.</p> :
          <div className="space-y-2">
            {licencas.map(l => {
              const expired = l.status !== "ativa" || new Date(l.data_fim) < new Date();
              return (
                <div key={l.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3 gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{nomeCampeonato(l.campeonato_id)}</p>
                    <p className="text-xs text-muted-foreground">
                      {l.data_inicio} → {l.data_fim} • <span className="uppercase">{l.plano}</span> • {l.max_equipas} equipas
                    </p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${expired ? "bg-destructive/10 text-destructive" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"}`}>
                    {expired ? "expirada" : l.status}
                  </span>
                  <Select value={l.status} onValueChange={(v) => handleStatus(l.id, v)}>
                    <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ativa">ativa</SelectItem>
                      <SelectItem value="suspensa">suspensa</SelectItem>
                      <SelectItem value="cancelada">cancelada</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDelete(l.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>
        }
      </div>
    </div>
  );
};

export default LicencaManager;
