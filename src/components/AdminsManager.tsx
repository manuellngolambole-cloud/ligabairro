import { useMemo, useState } from "react";
import {
  useAdminsCampeonato,
  useCreateAdminCampeonato,
  useUpdateAdminCampeonato,
  useDeleteAdminCampeonato,
  useCampeonatos,
  useProfiles,
  useLicencas,
} from "@/hooks/useDatabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  UserPlus,
  Loader2,
  MoreVertical,
  Trash2,
  Crown,
  Shield,
  Pencil,
  Siren,
  Eye,
  ArrowUpDown,
  Trophy,
  Users,
  ShieldCheck,
} from "lucide-react";

type Tipo = "principal" | "auxiliar" | "editor" | "arbitro" | "leitor";

const TIPO_META: Record<Tipo, { label: string; icon: any; color: string }> = {
  principal: { label: "Admin Principal", icon: Crown, color: "bg-sport-gold/20 text-sport-gold" },
  auxiliar: { label: "Admin Auxiliar", icon: Shield, color: "bg-primary/10 text-primary" },
  editor: { label: "Editor", icon: Pencil, color: "bg-accent/10 text-accent" },
  arbitro: { label: "Árbitro", icon: Siren, color: "bg-orange-500/10 text-orange-600 dark:text-orange-400" },
  leitor: { label: "Leitor", icon: Eye, color: "bg-muted text-muted-foreground" },
};

const TIPOS: Tipo[] = ["principal", "auxiliar", "editor", "arbitro", "leitor"];

type SortKey = "nome" | "campeonato" | "tipo" | "created_at";

const formatDate = (d?: string | null) => {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("pt-PT");
  } catch {
    return "—";
  }
};

const AdminsManager = () => {
  const { data: admins = [], isLoading } = useAdminsCampeonato();
  const { data: campeonatos = [] } = useCampeonatos();
  const { data: profiles = [] } = useProfiles();
  const { data: licencas = [] } = useLicencas();
  const createAdmin = useCreateAdminCampeonato();
  const updateAdmin = useUpdateAdminCampeonato();
  const deleteAdmin = useDeleteAdminCampeonato();
  const { toast } = useToast();

  // Form state
  const [formUser, setFormUser] = useState("");
  const [formCamp, setFormCamp] = useState("");
  const [formTipo, setFormTipo] = useState<Tipo>("auxiliar");

  // Filters
  const [search, setSearch] = useState("");
  const [filterCamp, setFilterCamp] = useState<string>("all");
  const [filterTipo, setFilterTipo] = useState<string>("all");
  const [filterLicenca, setFilterLicenca] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortAsc, setSortAsc] = useState(false);

  // Edit dialog state
  const [editRow, setEditRow] = useState<any | null>(null);
  const [editCamp, setEditCamp] = useState<string>("");

  const licencaAtivaMap = useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    const map: Record<string, boolean> = {};
    licencas.forEach((l: any) => {
      const active =
        l.status === "ativa" && l.data_inicio <= today && l.data_fim >= today;
      if (active) map[l.campeonato_id] = true;
    });
    return map;
  }, [licencas]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = admins.filter((r: any) => {
      if (q) {
        const hay = `${r.profiles?.nome ?? ""} ${r.profiles?.email ?? ""} ${r.campeonatos?.nome ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filterCamp !== "all" && r.campeonato_id !== filterCamp) return false;
      if (filterTipo !== "all" && r.tipo !== filterTipo) return false;
      const ativa = !!licencaAtivaMap[r.campeonato_id];
      if (filterLicenca === "ativa" && !ativa) return false;
      if (filterLicenca === "expirada" && ativa) return false;
      return true;
    });
    rows = [...rows].sort((a: any, b: any) => {
      const dir = sortAsc ? 1 : -1;
      const av =
        sortKey === "nome"
          ? (a.profiles?.nome ?? "").toLowerCase()
          : sortKey === "campeonato"
          ? (a.campeonatos?.nome ?? "").toLowerCase()
          : sortKey === "tipo"
          ? a.tipo ?? ""
          : a.created_at ?? "";
      const bv =
        sortKey === "nome"
          ? (b.profiles?.nome ?? "").toLowerCase()
          : sortKey === "campeonato"
          ? (b.campeonatos?.nome ?? "").toLowerCase()
          : sortKey === "tipo"
          ? b.tipo ?? ""
          : b.created_at ?? "";
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });
    return rows;
  }, [admins, search, filterCamp, filterTipo, filterLicenca, sortKey, sortAsc, licencaAtivaMap]);

  const stats = useMemo(() => {
    const counts: Record<Tipo, number> = { principal: 0, auxiliar: 0, editor: 0, arbitro: 0, leitor: 0 };
    const camps = new Set<string>();
    admins.forEach((r: any) => {
      if (r.tipo in counts) counts[r.tipo as Tipo] += 1;
      camps.add(r.campeonato_id);
    });
    return { total: admins.length, campeonatos: camps.size, ...counts };
  }, [admins]);

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setSortAsc((v) => !v);
    else {
      setSortKey(k);
      setSortAsc(true);
    }
  };

  const handleAdd = async () => {
    if (!formUser || !formCamp) {
      toast({ title: "Selecione utilizador e campeonato", variant: "destructive" });
      return;
    }
    try {
      await createAdmin.mutateAsync({ user_id: formUser, campeonato_id: formCamp, tipo: formTipo });
      toast({ title: "Administrador adicionado" });
      setFormUser("");
      setFormCamp("");
      setFormTipo("auxiliar");
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const changeTipo = async (row: any, tipo: Tipo) => {
    if (row.tipo === tipo) return;
    try {
      await updateAdmin.mutateAsync({ id: row.id, tipo });
      toast({ title: `Cargo alterado para ${TIPO_META[tipo].label}` });
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const changeCamp = async () => {
    if (!editRow || !editCamp || editCamp === editRow.campeonato_id) {
      setEditRow(null);
      return;
    }
    try {
      await updateAdmin.mutateAsync({ id: editRow.id, campeonato_id: editCamp });
      toast({ title: "Campeonato alterado" });
      setEditRow(null);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const remove = async (row: any) => {
    if (!confirm(`Remover ${row.profiles?.nome ?? "administrador"} de ${row.campeonatos?.nome ?? "campeonato"}?`)) return;
    try {
      await deleteAdmin.mutateAsync(row.id);
      toast({ title: "Administrador removido" });
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const statCards = [
    { label: "Total", value: stats.total, icon: Users, color: "bg-primary/10 text-primary" },
    { label: "Principais", value: stats.principal ?? 0, icon: Crown, color: "bg-sport-gold/20 text-sport-gold" },
    { label: "Auxiliares", value: stats.auxiliar ?? 0, icon: Shield, color: "bg-primary/10 text-primary" },
    { label: "Editores", value: stats.editor ?? 0, icon: Pencil, color: "bg-accent/10 text-accent" },
    { label: "Árbitros", value: stats.arbitro ?? 0, icon: Siren, color: "bg-orange-500/10 text-orange-600 dark:text-orange-400" },
    { label: "Leitores", value: stats.leitor ?? 0, icon: Eye, color: "bg-muted text-muted-foreground" },
    { label: "Campeonatos", value: stats.campeonatos, icon: Trophy, color: "bg-primary/10 text-primary" },
  ];

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {statCards.map((s) => (
          <div key={s.label} className="stat-card flex items-center gap-3 p-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${s.color}`}>
              <s.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="font-heading text-xl font-bold text-foreground">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Form */}
      <div className="stat-card">
        <h3 className="mb-4 flex items-center gap-2 font-heading text-lg font-bold text-foreground">
          <UserPlus className="h-5 w-5" /> Adicionar Administrador
        </h3>
        <div className="grid gap-3 md:grid-cols-4">
          <Select value={formUser} onValueChange={setFormUser}>
            <SelectTrigger><SelectValue placeholder="Utilizador" /></SelectTrigger>
            <SelectContent>
              {profiles.map((p: any) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.nome} <span className="text-muted-foreground">({p.email})</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={formCamp} onValueChange={setFormCamp}>
            <SelectTrigger><SelectValue placeholder="Campeonato" /></SelectTrigger>
            <SelectContent>
              {campeonatos.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={formTipo} onValueChange={(v) => setFormTipo(v as Tipo)}>
            <SelectTrigger><SelectValue placeholder="Cargo" /></SelectTrigger>
            <SelectContent>
              {TIPOS.map((t) => (
                <SelectItem key={t} value={t}>{TIPO_META[t].label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={handleAdd} disabled={createAdmin.isPending} className="gap-2">
            {createAdmin.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            Adicionar
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="stat-card space-y-4">
        <div className="grid gap-3 md:grid-cols-4">
          <Input
            placeholder="Pesquisar nome, email ou campeonato..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select value={filterCamp} onValueChange={setFilterCamp}>
            <SelectTrigger><SelectValue placeholder="Campeonato" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os campeonatos</SelectItem>
              {campeonatos.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterTipo} onValueChange={setFilterTipo}>
            <SelectTrigger><SelectValue placeholder="Cargo" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os cargos</SelectItem>
              {TIPOS.map((t) => (
                <SelectItem key={t} value={t}>{TIPO_META[t].label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterLicenca} onValueChange={setFilterLicenca}>
            <SelectTrigger><SelectValue placeholder="Licença" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Qualquer licença</SelectItem>
              <SelectItem value="ativa">Licença ativa</SelectItem>
              <SelectItem value="expirada">Licença expirada/sem</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <button className="flex items-center gap-1 font-heading text-xs uppercase" onClick={() => toggleSort("nome")}>
                    Utilizador <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>
                  <button className="flex items-center gap-1 font-heading text-xs uppercase" onClick={() => toggleSort("campeonato")}>
                    Campeonato <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>
                  <button className="flex items-center gap-1 font-heading text-xs uppercase" onClick={() => toggleSort("tipo")}>
                    Cargo <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead>Licença</TableHead>
                <TableHead>
                  <button className="flex items-center gap-1 font-heading text-xs uppercase" onClick={() => toggleSort("created_at")}>
                    Adicionado <ArrowUpDown className="h-3 w-3" />
                  </button>
                </TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">A carregar...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">Nenhum administrador encontrado.</TableCell></TableRow>
              ) : (
                filtered.map((r: any) => {
                  const meta = TIPO_META[r.tipo as Tipo] ?? TIPO_META.auxiliar;
                  const Icon = meta.icon;
                  const ativa = !!licencaAtivaMap[r.campeonato_id];
                  return (
                    <TableRow key={r.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground">{r.profiles?.nome ?? "—"}</span>
                          <span className="text-xs text-muted-foreground">{r.profiles?.email ?? "—"}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {r.campeonatos?.logotipo_url ? (
                            <img src={r.campeonatos.logotipo_url} alt="" className="h-8 w-8 rounded object-cover" />
                          ) : (
                            <div className="h-8 w-8 rounded" style={{ backgroundColor: r.campeonatos?.cor_primaria || "hsl(var(--muted))" }} />
                          )}
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-foreground">{r.campeonatos?.nome ?? "—"}</span>
                            {r.campeonatos?.epoca && (
                              <span className="text-xs text-muted-foreground">{r.campeonatos.epoca}</span>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={`gap-1 ${meta.color}`} variant="secondary">
                          <Icon className="h-3 w-3" /> {meta.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {ativa ? (
                          <Badge variant="secondary" className="gap-1 bg-primary/10 text-primary">
                            <ShieldCheck className="h-3 w-3" /> Ativa
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-destructive/10 text-destructive">Expirada</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(r.created_at)}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon"><MoreVertical className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Alterar cargo</DropdownMenuLabel>
                            {TIPOS.map((t) => {
                              const M = TIPO_META[t];
                              const I = M.icon;
                              return (
                                <DropdownMenuItem key={t} disabled={r.tipo === t} onClick={() => changeTipo(r, t)}>
                                  <I className="mr-2 h-4 w-4" /> {M.label}
                                </DropdownMenuItem>
                              );
                            })}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => { setEditRow(r); setEditCamp(r.campeonato_id); }}>
                              <Trophy className="mr-2 h-4 w-4" /> Alterar campeonato
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-destructive" onClick={() => remove(r)}>
                              <Trash2 className="mr-2 h-4 w-4" /> Remover
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Change championship inline dialog */}
      {editRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setEditRow(null)}>
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6" onClick={(e) => e.stopPropagation()}>
            <h4 className="mb-4 font-heading text-lg font-bold text-foreground">Alterar campeonato</h4>
            <p className="mb-3 text-sm text-muted-foreground">
              {editRow.profiles?.nome} — atualmente em <strong>{editRow.campeonatos?.nome}</strong>
            </p>
            <Select value={editCamp} onValueChange={setEditCamp}>
              <SelectTrigger><SelectValue placeholder="Novo campeonato" /></SelectTrigger>
              <SelectContent>
                {campeonatos.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setEditRow(null)}>Cancelar</Button>
              <Button onClick={changeCamp} disabled={updateAdmin.isPending}>
                {updateAdmin.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Guardar"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminsManager;
