import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import {
  Trash2,
  Plus,
  Loader2,
  Crown,
  Shield,
  Users,
  User,
  MoreVertical,
  Pencil,
  RotateCw,
  PauseCircle,
  PlayCircle,
  XCircle,
} from "lucide-react";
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
  observacoes?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface AdminRow {
  id: string;
  user_id: string;
  tipo: string;
  nome?: string | null;
  email?: string | null;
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

const STATUS_STYLE: Record<string, string> = {
  ativa: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  suspensa: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-300",
  cancelada: "bg-destructive/10 text-destructive",
  expirada: "bg-destructive/10 text-destructive",
};

const daysBetween = (fim: string) =>
  Math.ceil((new Date(fim).getTime() - Date.now()) / (1000 * 60 * 60 * 24));

const addDays = (base: string, days: number) => {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

async function fetchAdminsFor(campeonatoId: string): Promise<AdminRow[]> {
  const { data: admins } = await supabase
    .from("admins_campeonato")
    .select("id, user_id, tipo")
    .eq("campeonato_id", campeonatoId);
  const rows = (admins as any[]) ?? [];
  if (rows.length === 0) return [];
  const ids = Array.from(new Set(rows.map((r) => r.user_id)));
  const { data: profs } = await supabase
    .from("profiles")
    .select("id, nome, email")
    .in("id", ids);
  const byId = new Map((profs ?? []).map((p: any) => [p.id, p]));
  return rows.map((r) => ({
    id: r.id,
    user_id: r.user_id,
    tipo: r.tipo,
    nome: byId.get(r.user_id)?.nome ?? null,
    email: byId.get(r.user_id)?.email ?? null,
  }));
}

const LicencaManager = () => {
  const { toast } = useToast();
  const { data: campeonatos = [] } = useCampeonatos();

  const [licencas, setLicencas] = useState<Licenca[]>([]);
  const [loading, setLoading] = useState(false);
  const [adminsByCamp, setAdminsByCamp] = useState<Record<string, AdminRow[]>>({});

  const [campeonatoId, setCampeonatoId] = useState("");
  const [summary, setSummary] = useState<CampSummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [titularId, setTitularId] = useState("");

  const [dataInicio, setDataInicio] = useState(new Date().toISOString().slice(0, 10));
  const [dataFim, setDataFim] = useState(addDays(new Date().toISOString().slice(0, 10), 365));
  const [plano, setPlano] = useState<"basico" | "standard" | "premium">("standard");
  const [observacoes, setObservacoes] = useState("");
  const [saving, setSaving] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<Licenca | null>(null);
  const [renewOpen, setRenewOpen] = useState(false);
  const [renewing, setRenewing] = useState<Licenca | null>(null);
  const [renewDate, setRenewDate] = useState("");

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("licencas" as any)
      .select("*")
      .order("created_at", { ascending: false });
    const lics = ((data as any) ?? []) as Licenca[];
    setLicencas(lics);
    // Batch-fetch admins for the campeonatos that appear in the list
    const camps = Array.from(new Set(lics.map((l) => l.campeonato_id)));
    const results = await Promise.all(camps.map((c) => fetchAdminsFor(c).then((rs) => [c, rs] as const)));
    setAdminsByCamp(Object.fromEntries(results));
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!campeonatoId) {
      setSummary(null);
      setTitularId("");
      return;
    }
    let cancelled = false;
    (async () => {
      setLoadingSummary(true);
      const [admins, equipasRes, jogadoresRes, arbitrosRes] = await Promise.all([
        fetchAdminsFor(campeonatoId),
        supabase.from("equipas").select("id", { count: "exact", head: true }).eq("campeonato_id", campeonatoId),
        supabase
          .from("jogadores")
          .select("id, equipas!inner(campeonato_id)", { count: "exact", head: true })
          .eq("equipas.campeonato_id", campeonatoId),
        supabase.from("arbitros").select("id", { count: "exact", head: true }),
      ]);
      if (cancelled) return;
      const principal = admins.find((a) => a.tipo === "principal") ?? null;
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
    return () => {
      cancelled = true;
    };
  }, [campeonatoId]);

  const campeonato = useMemo(
    () => (campeonatos as any[]).find((c) => c.id === campeonatoId),
    [campeonatos, campeonatoId]
  );

  const handleCreate = async () => {
    if (!campeonatoId) return toast({ title: "Selecione um campeonato", variant: "destructive" });
    if (!titularId) return toast({ title: "Selecione o titular da licença", variant: "destructive" });
    if (!plano) return toast({ title: "Selecione um plano", variant: "destructive" });
    if (!dataInicio || !dataFim) return toast({ title: "Preencha as datas", variant: "destructive" });
    if (new Date(dataFim) < new Date(dataInicio))
      return toast({ title: "Data de fim inválida", description: "Deve ser posterior à data de início", variant: "destructive" });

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
      observacoes: observacoes || null,
    } as any);
    setSaving(false);
    if (error) return toast({ title: "Erro ao criar licença", description: error.message, variant: "destructive" });
    toast({ title: "Licença criada com sucesso" });
    setCampeonatoId("");
    setTitularId("");
    setSummary(null);
    setObservacoes("");
    load();
  };

  const handleStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("licencas" as any).update({ status } as any).eq("id", id);
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else {
      toast({ title: `Estado alterado para ${status}` });
      load();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Eliminar licença? Esta ação não pode ser revertida.")) return;
    const { error } = await supabase.from("licencas" as any).delete().eq("id", id);
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else load();
  };

  const openEdit = (l: Licenca) => {
    setEditing({ ...l });
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!editing) return;
    const { error } = await supabase
      .from("licencas" as any)
      .update({
        data_inicio: editing.data_inicio,
        data_fim: editing.data_fim,
        plano: editing.plano,
        max_admins: editing.max_admins,
        max_equipas: editing.max_equipas,
        observacoes: editing.observacoes ?? null,
        status: editing.status,
      } as any)
      .eq("id", editing.id);
    if (error) return toast({ title: "Erro", description: error.message, variant: "destructive" });
    toast({ title: "Licença atualizada" });
    setEditOpen(false);
    setEditing(null);
    load();
  };

  const openRenew = (l: Licenca) => {
    setRenewing(l);
    const base = new Date(l.data_fim) < new Date() ? new Date().toISOString().slice(0, 10) : l.data_fim;
    setRenewDate(addDays(base, 365));
    setRenewOpen(true);
  };

  const quickRenew = (days: number) => {
    if (!renewing) return;
    const base = new Date(renewing.data_fim) < new Date() ? new Date().toISOString().slice(0, 10) : renewing.data_fim;
    setRenewDate(addDays(base, days));
  };

  const confirmRenew = async () => {
    if (!renewing || !renewDate) return;
    const { error } = await supabase
      .from("licencas" as any)
      .update({ data_fim: renewDate, status: "ativa" } as any)
      .eq("id", renewing.id);
    if (error) return toast({ title: "Erro", description: error.message, variant: "destructive" });
    toast({ title: "Licença renovada", description: `Nova data de fim: ${renewDate}` });
    setRenewOpen(false);
    setRenewing(null);
    load();
  };

  const nomeCampeonato = (cid: string) =>
    (campeonatos.find((c: any) => c.id === cid) as any)?.nome ?? cid.slice(0, 8);

  const principalDe = (cid: string) => {
    const admins = adminsByCamp[cid] ?? [];
    const p = admins.find((a) => a.tipo === "principal");
    return p ? p.nome || p.email || p.user_id.slice(0, 8) : "—";
  };

  return (
    <div className="space-y-6">
      <div className="stat-card">
        <h3 className="mb-4 font-heading text-lg font-bold text-foreground flex items-center gap-2">
          <Plus className="h-5 w-5" /> Nova Licença
        </h3>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <div>
              <Label>Campeonato *</Label>
              <Select value={campeonatoId} onValueChange={setCampeonatoId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Selecionar campeonato" />
                </SelectTrigger>
                <SelectContent>
                  {campeonatos.map((c: any) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nome}
                      {c.epoca ? ` — ${c.epoca}` : ""}
                    </SelectItem>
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
                        <p className="text-xs text-muted-foreground">Temporada: {campeonato?.epoca ?? "—"}</p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase text-muted-foreground flex items-center gap-1">
                        <Crown className="h-3 w-3" /> Admin Principal
                      </p>
                      <p className="text-sm">
                        {summary.principal ? (
                          summary.principal.nome || summary.principal.email || "—"
                        ) : (
                          <span className="text-muted-foreground">Nenhum atribuído</span>
                        )}
                      </p>
                    </div>

                    {summary.admins.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase text-muted-foreground flex items-center gap-1">
                          <Users className="h-3 w-3" /> Administradores ({summary.admins.length})
                        </p>
                        <ul className="text-sm space-y-0.5">
                          {summary.admins.map((a) => (
                            <li key={a.id} className="flex items-center justify-between">
                              <span className="truncate">• {a.nome || a.email || a.user_id.slice(0, 8)}</span>
                              <span className="text-xs text-muted-foreground ml-2">{TIPO_LABEL[a.tipo] ?? a.tipo}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
                      <div>
                        <p className="text-xs text-muted-foreground">Equipas</p>
                        <p className="font-bold">{summary.equipas}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Jogadores</p>
                        <p className="font-bold">{summary.jogadores}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Árbitros</p>
                        <p className="font-bold">{summary.arbitros}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <Label className="flex items-center gap-1">
                <User className="h-3 w-3" /> Titular da licença *
              </Label>
              <Select value={titularId} onValueChange={setTitularId} disabled={!summary || summary.admins.length === 0}>
                <SelectTrigger className="mt-1">
                  <SelectValue
                    placeholder={
                      !campeonatoId
                        ? "Selecione primeiro o campeonato"
                        : summary && summary.admins.length === 0
                        ? "Sem administradores atribuídos"
                        : "Selecionar titular"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {summary?.admins.map((a) => (
                    <SelectItem key={a.user_id} value={a.user_id}>
                      {a.nome || a.email || a.user_id.slice(0, 8)} — {TIPO_LABEL[a.tipo] ?? a.tipo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-muted-foreground">Por defeito, o Admin Principal do campeonato.</p>
            </div>

            <div>
              <Label>Plano *</Label>
              <Select value={plano} onValueChange={(v: any) => setPlano(v)}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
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
                <Label>Data de início *</Label>
                <Input className="mt-1" type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
              </div>
              <div>
                <Label>Data de fim *</Label>
                <Input className="mt-1" type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
              </div>
            </div>

            <div>
              <Label>Observações</Label>
              <Textarea
                className="mt-1"
                rows={2}
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Notas internas (opcional)"
              />
            </div>

            <Button onClick={handleCreate} disabled={saving || !campeonatoId || !titularId} className="w-full gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Criar Licença
            </Button>
          </div>
        </div>
      </div>

      <div className="stat-card">
        <h3 className="mb-4 font-heading text-lg font-bold text-foreground">Licenças</h3>
        {loading ? (
          <p className="text-sm text-muted-foreground">A carregar...</p>
        ) : licencas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sem licenças.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-muted-foreground border-b border-border">
                  <th className="py-2 pr-3">Campeonato</th>
                  <th className="py-2 pr-3">Titular / Principal</th>
                  <th className="py-2 pr-3">Plano</th>
                  <th className="py-2 pr-3">Estado</th>
                  <th className="py-2 pr-3">Período</th>
                  <th className="py-2 pr-3">Dias</th>
                  <th className="py-2 pr-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {licencas.map((l) => {
                  const remaining = daysBetween(l.data_fim);
                  const expired = remaining < 0;
                  const effectiveStatus = expired && l.status === "ativa" ? "expirada" : l.status;
                  return (
                    <tr key={l.id} className="border-b border-border/50 hover:bg-muted/30">
                      <td className="py-2 pr-3 font-medium">{nomeCampeonato(l.campeonato_id)}</td>
                      <td className="py-2 pr-3 text-muted-foreground">{principalDe(l.campeonato_id)}</td>
                      <td className="py-2 pr-3 uppercase text-xs">{l.plano}</td>
                      <td className="py-2 pr-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[effectiveStatus] ?? ""}`}>
                          {effectiveStatus}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-xs text-muted-foreground whitespace-nowrap">
                        {l.data_inicio} → {l.data_fim}
                      </td>
                      <td className="py-2 pr-3 text-xs font-semibold">
                        {expired ? <span className="text-destructive">expirada</span> : `${remaining}d`}
                      </td>
                      <td className="py-2 pr-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEdit(l)}>
                              <Pencil className="h-4 w-4 mr-2" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openRenew(l)}>
                              <RotateCw className="h-4 w-4 mr-2" /> Renovar
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {l.status !== "ativa" && (
                              <DropdownMenuItem onClick={() => handleStatus(l.id, "ativa")}>
                                <PlayCircle className="h-4 w-4 mr-2" /> Ativar
                              </DropdownMenuItem>
                            )}
                            {l.status !== "suspensa" && (
                              <DropdownMenuItem onClick={() => handleStatus(l.id, "suspensa")}>
                                <PauseCircle className="h-4 w-4 mr-2" /> Suspender
                              </DropdownMenuItem>
                            )}
                            {l.status !== "cancelada" && (
                              <DropdownMenuItem onClick={() => handleStatus(l.id, "cancelada")}>
                                <XCircle className="h-4 w-4 mr-2" /> Cancelar
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleDelete(l.id)} className="text-destructive">
                              <Trash2 className="h-4 w-4 mr-2" /> Eliminar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* EDIT DIALOG */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar Licença</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div className="text-sm text-muted-foreground">
                Campeonato: <span className="font-semibold text-foreground">{nomeCampeonato(editing.campeonato_id)}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Data de início</Label>
                  <Input
                    type="date"
                    value={editing.data_inicio}
                    onChange={(e) => setEditing({ ...editing, data_inicio: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Data de fim</Label>
                  <Input
                    type="date"
                    value={editing.data_fim}
                    onChange={(e) => setEditing({ ...editing, data_fim: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Plano</Label>
                  <Select
                    value={editing.plano}
                    onValueChange={(v) => {
                      const lim = PLANOS[v];
                      setEditing({ ...editing, plano: v, max_admins: lim.admins, max_equipas: lim.equipas });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(PLANOS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {v.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Estado</Label>
                  <Select value={editing.status} onValueChange={(v) => setEditing({ ...editing, status: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ativa">Ativa</SelectItem>
                      <SelectItem value="suspensa">Suspensa</SelectItem>
                      <SelectItem value="cancelada">Cancelada</SelectItem>
                      <SelectItem value="expirada">Expirada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Máx. equipas</Label>
                  <Input
                    type="number"
                    min={1}
                    value={editing.max_equipas}
                    onChange={(e) => setEditing({ ...editing, max_equipas: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <Label>Máx. administradores</Label>
                  <Input
                    type="number"
                    min={1}
                    value={editing.max_admins}
                    onChange={(e) => setEditing({ ...editing, max_admins: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>
              <div>
                <Label>Observações</Label>
                <Textarea
                  rows={2}
                  value={editing.observacoes ?? ""}
                  onChange={(e) => setEditing({ ...editing, observacoes: e.target.value })}
                />
              </div>
              {editing.created_at && (
                <div className="text-xs text-muted-foreground border-t border-border pt-2 space-y-0.5">
                  <p>Criada em: {new Date(editing.created_at).toLocaleString("pt-PT")}</p>
                  {editing.updated_at && <p>Última alteração: {new Date(editing.updated_at).toLocaleString("pt-PT")}</p>}
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={saveEdit}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* RENEW DIALOG */}
      <Dialog open={renewOpen} onOpenChange={setRenewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Renovar Licença</DialogTitle>
          </DialogHeader>
          {renewing && (
            <div className="space-y-3">
              <div className="text-sm text-muted-foreground">
                Campeonato: <span className="font-semibold text-foreground">{nomeCampeonato(renewing.campeonato_id)}</span>
              </div>
              <div className="text-sm">
                Data de fim atual: <span className="font-semibold">{renewing.data_fim}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => quickRenew(30)}>+30 dias</Button>
                <Button variant="outline" size="sm" onClick={() => quickRenew(90)}>+90 dias</Button>
                <Button variant="outline" size="sm" onClick={() => quickRenew(180)}>+180 dias</Button>
                <Button variant="outline" size="sm" onClick={() => quickRenew(365)}>+365 dias</Button>
              </div>
              <div>
                <Label>Nova data de fim</Label>
                <Input type="date" value={renewDate} onChange={(e) => setRenewDate(e.target.value)} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRenewOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={confirmRenew}>Confirmar renovação</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LicencaManager;
