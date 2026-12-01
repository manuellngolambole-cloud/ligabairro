import { useMemo, useState } from "react";
import { useArbitrosAdmin, useCampeonatos, useUpdateArbitro, useJogos } from "@/hooks/useDatabase";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ArbitroDialog, EditArbitroButton, DeleteArbitroButton } from "@/components/ArbitroForm";
import { useToast } from "@/hooks/use-toast";
import { Gavel, User, MoreVertical, Eye, CheckCircle2, XCircle, Trophy, Users, Square } from "lucide-react";

const ESTADO_META: Record<string, { label: string; color: string }> = {
  ativo: { label: "Ativo", color: "bg-primary/10 text-primary" },
  inativo: { label: "Inativo", color: "bg-muted text-muted-foreground" },
  suspenso: { label: "Suspenso", color: "bg-destructive/10 text-destructive" },
};

const FUNCAO_LABEL: Record<string, string> = {
  principal: "Principal",
  auxiliar: "Auxiliar",
  quarto: "4.º Árbitro",
  var: "VAR",
};

const formatDate = (d?: string | null) => {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("pt-PT"); } catch { return "—"; }
};

const ArbitroProfileDialog = ({ arbitro, onClose }: { arbitro: any | null; onClose: () => void }) => {
  const { data: jogos = [] } = useJogos();
  const { data: cartoes = [] } = useQuery({
    queryKey: ["cartoes-arbitro"],
    queryFn: async () => {
      const { data, error } = await supabase.from("cartoes").select("*, jogos!inner(arbitro_id)");
      if (error) throw error;
      return data ?? [];
    },
  });
  if (!arbitro) return null;

  const jogosApitados = jogos.filter((j: any) => j.arbitro_id === arbitro.id);
  const finalizados = jogosApitados.filter((j: any) => j.status === "finalizado");
  const cartoesArbitro = (cartoes as any[]).filter((c: any) => c.jogos?.arbitro_id === arbitro.id);
  const amarelos = cartoesArbitro.filter((c) => c.tipo === "amarelo").length;
  const vermelhos = cartoesArbitro.filter((c) => c.tipo === "vermelho").length;

  return (
    <Dialog open={!!arbitro} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle className="font-heading">Perfil do Árbitro</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            {arbitro.foto_url ? (
              <img src={arbitro.foto_url} alt={arbitro.nome} className="h-20 w-20 rounded-full object-cover" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
                <User className="h-10 w-10 text-muted-foreground" />
              </div>
            )}
            <div>
              <h3 className="font-heading text-xl font-bold text-foreground">{arbitro.nome}</h3>
              <p className="text-sm text-muted-foreground">{FUNCAO_LABEL[arbitro.funcao] ?? "—"}</p>
              <p className="text-xs text-muted-foreground">{arbitro.campeonato?.nome ?? "Sem campeonato"}</p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 text-sm">
            <div><span className="text-muted-foreground">Telefone:</span> {arbitro.telefone ?? "—"}</div>
            <div><span className="text-muted-foreground">Email:</span> {arbitro.email ?? "—"}</div>
            <div><span className="text-muted-foreground">Estado:</span> {ESTADO_META[arbitro.estado]?.label ?? arbitro.estado}</div>
            <div><span className="text-muted-foreground">Criado em:</span> {formatDate(arbitro.created_at)}</div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="stat-card p-3 text-center">
              <p className="text-xs text-muted-foreground">Jogos</p>
              <p className="font-heading text-xl font-bold">{jogosApitados.length}</p>
            </div>
            <div className="stat-card p-3 text-center">
              <p className="text-xs text-muted-foreground">Finalizados</p>
              <p className="font-heading text-xl font-bold">{finalizados.length}</p>
            </div>
            <div className="stat-card p-3 text-center">
              <p className="text-xs text-muted-foreground">Amarelos</p>
              <p className="font-heading text-xl font-bold text-yellow-600">{amarelos}</p>
            </div>
            <div className="stat-card p-3 text-center">
              <p className="text-xs text-muted-foreground">Vermelhos</p>
              <p className="font-heading text-xl font-bold text-destructive">{vermelhos}</p>
            </div>
          </div>
          <div>
            <h4 className="mb-2 font-heading text-sm font-bold">Últimos jogos</h4>
            <div className="space-y-1 max-h-56 overflow-auto">
              {finalizados.slice(0, 8).map((j: any) => (
                <div key={j.id} className="flex items-center justify-between rounded bg-muted/50 px-3 py-2 text-sm">
                  <span>{j.equipa_casa?.nome} vs {j.equipa_fora?.nome}</span>
                  <span className="font-heading font-bold">{j.resultado_casa}-{j.resultado_fora}</span>
                </div>
              ))}
              {finalizados.length === 0 && <p className="text-xs text-muted-foreground">Sem jogos apitados.</p>}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const ArbitrosManager = () => {
  const { data: arbitros = [], isLoading } = useArbitrosAdmin();
  const { data: campeonatos = [] } = useCampeonatos();
  const updateArbitro = useUpdateArbitro();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [filterCamp, setFilterCamp] = useState<string>("all");
  const [filterEstado, setFilterEstado] = useState<string>("all");
  const [profileRow, setProfileRow] = useState<any | null>(null);
  const [changeCampRow, setChangeCampRow] = useState<any | null>(null);
  const [newCampId, setNewCampId] = useState<string>("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (arbitros as any[]).filter((a) => {
      if (q) {
        const hay = `${a.nome ?? ""} ${a.telefone ?? ""} ${a.email ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filterCamp !== "all" && a.campeonato_id !== filterCamp) return false;
      if (filterEstado !== "all" && a.estado !== filterEstado) return false;
      return true;
    });
  }, [arbitros, search, filterCamp, filterEstado]);

  const stats = useMemo(() => {
    const list = arbitros as any[];
    return {
      total: list.length,
      ativos: list.filter((a) => a.estado === "ativo").length,
      inativos: list.filter((a) => a.estado !== "ativo").length,
      campeonatos: new Set(list.map((a) => a.campeonato_id).filter(Boolean)).size,
    };
  }, [arbitros]);

  const setEstado = async (row: any, estado: string) => {
    try {
      await updateArbitro.mutateAsync({ id: row.id, estado });
      toast({ title: `Estado alterado para ${ESTADO_META[estado]?.label ?? estado}` });
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const doChangeCamp = async () => {
    if (!changeCampRow || !newCampId) return;
    try {
      await updateArbitro.mutateAsync({ id: changeCampRow.id, campeonato_id: newCampId });
      toast({ title: "Campeonato alterado" });
      setChangeCampRow(null);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const statCards = [
    { label: "Total", value: stats.total, icon: Users, color: "bg-primary/10 text-primary" },
    { label: "Ativos", value: stats.ativos, icon: CheckCircle2, color: "bg-primary/10 text-primary" },
    { label: "Inativos", value: stats.inativos, icon: XCircle, color: "bg-muted text-muted-foreground" },
    { label: "Campeonatos", value: stats.campeonatos, icon: Trophy, color: "bg-sport-gold/20 text-sport-gold" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {statCards.map((s) => (
          <div key={s.label} className="stat-card flex items-center gap-2 p-2.5 sm:gap-3 sm:p-3">
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 ${s.color}`}>
              <s.icon className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="font-heading text-lg font-bold text-foreground sm:text-xl">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="stat-card space-y-4 p-3 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-heading text-lg font-bold flex items-center gap-2">
            <Gavel className="h-5 w-5" /> Árbitros
          </h3>
          <ArbitroDialog />
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <Input placeholder="Pesquisar nome, telefone ou email..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select value={filterCamp} onValueChange={setFilterCamp}>
            <SelectTrigger><SelectValue placeholder="Campeonato" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os campeonatos</SelectItem>
              {campeonatos.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterEstado} onValueChange={setFilterEstado}>
            <SelectTrigger><SelectValue placeholder="Estado" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os estados</SelectItem>
              <SelectItem value="ativo">Ativo</SelectItem>
              <SelectItem value="inativo">Inativo</SelectItem>
              <SelectItem value="suspenso">Suspenso</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 sm:hidden">
          {isLoading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">A carregar...</p>
          ) : filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Nenhum árbitro encontrado.</p>
          ) : filtered.map((a) => {
            const est = ESTADO_META[a.estado] ?? ESTADO_META.ativo;
            return (
              <div key={a.id} className="rounded-lg border border-border bg-card p-3">
                <div className="flex items-start gap-2.5">
                  {a.foto_url ? (
                    <img src={a.foto_url} alt={a.nome} className="h-10 w-10 shrink-0 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
                      <User className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{a.nome}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{a.campeonato?.nome ?? "Sem campeonato"}</p>
                      </div>
                      <Badge variant="secondary" className={`shrink-0 text-[10px] ${est.color}`}>{est.label}</Badge>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2">
                      <div className="min-w-0 text-[11px] text-muted-foreground">
                        <span className="font-medium text-foreground">{FUNCAO_LABEL[a.funcao] ?? "—"}</span>
                        {a.telefone && <span> · {a.telefone}</span>}
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0"><MoreVertical className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setProfileRow(a)}><Eye className="mr-2 h-4 w-4" /> Ver perfil</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem disabled={a.estado === "ativo"} onClick={() => setEstado(a, "ativo")}><CheckCircle2 className="mr-2 h-4 w-4" /> Ativar</DropdownMenuItem>
                          <DropdownMenuItem disabled={a.estado === "inativo"} onClick={() => setEstado(a, "inativo")}><XCircle className="mr-2 h-4 w-4" /> Desativar</DropdownMenuItem>
                          <DropdownMenuItem disabled={a.estado === "suspenso"} onClick={() => setEstado(a, "suspenso")}><Square className="mr-2 h-4 w-4" /> Suspender</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => { setChangeCampRow(a); setNewCampId(a.campeonato_id ?? ""); }}><Trophy className="mr-2 h-4 w-4" /> Alterar campeonato</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <div className="flex items-center gap-1 px-1"><EditArbitroButton arbitro={a} /><DeleteArbitroButton id={a.id} /></div>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden overflow-x-auto rounded-lg border border-border sm:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Árbitro</TableHead>
                <TableHead>Campeonato</TableHead>
                <TableHead>Função</TableHead>
                <TableHead>Contactos</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Criado</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">A carregar...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Nenhum árbitro encontrado.</TableCell></TableRow>
              ) : (
                filtered.map((a) => {
                  const est = ESTADO_META[a.estado] ?? ESTADO_META.ativo;
                  return (
                    <TableRow key={a.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {a.foto_url ? (
                            <img src={a.foto_url} alt={a.nome} className="h-9 w-9 rounded-full object-cover" />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">
                              <User className="h-4 w-4 text-muted-foreground" />
                            </div>
                          )}
                          <span className="font-medium text-foreground">{a.nome}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {a.campeonato ? (
                          <div className="flex items-center gap-2">
                            {a.campeonato.logotipo_url ? (
                              <img src={a.campeonato.logotipo_url} alt="" className="h-6 w-6 rounded object-cover" />
                            ) : (
                              <div className="h-6 w-6 rounded" style={{ backgroundColor: a.campeonato.cor_primaria || "hsl(var(--muted))" }} />
                            )}
                            <span className="text-sm">{a.campeonato.nome}</span>
                          </div>
                        ) : <span className="text-xs text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="text-sm">{FUNCAO_LABEL[a.funcao] ?? "—"}</TableCell>
                      <TableCell>
                        <div className="flex flex-col text-xs">
                          <span>{a.telefone ?? "—"}</span>
                          <span className="text-muted-foreground">{a.email ?? "—"}</span>
                        </div>
                      </TableCell>
                      <TableCell><Badge variant="secondary" className={est.color}>{est.label}</Badge></TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(a.created_at)}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon"><MoreVertical className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setProfileRow(a)}>
                              <Eye className="mr-2 h-4 w-4" /> Ver perfil
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuLabel>Estado</DropdownMenuLabel>
                            <DropdownMenuItem disabled={a.estado === "ativo"} onClick={() => setEstado(a, "ativo")}>
                              <CheckCircle2 className="mr-2 h-4 w-4" /> Ativar
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled={a.estado === "inativo"} onClick={() => setEstado(a, "inativo")}>
                              <XCircle className="mr-2 h-4 w-4" /> Desativar
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled={a.estado === "suspenso"} onClick={() => setEstado(a, "suspenso")}>
                              <Square className="mr-2 h-4 w-4" /> Suspender
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => { setChangeCampRow(a); setNewCampId(a.campeonato_id ?? ""); }}>
                              <Trophy className="mr-2 h-4 w-4" /> Alterar campeonato
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <div className="flex items-center gap-1 px-1">
                              <EditArbitroButton arbitro={a} />
                              <DeleteArbitroButton id={a.id} />
                            </div>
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

      <ArbitroProfileDialog arbitro={profileRow} onClose={() => setProfileRow(null)} />

      <Dialog open={!!changeCampRow} onOpenChange={(o) => !o && setChangeCampRow(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Alterar campeonato</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {changeCampRow?.nome} — atualmente em <strong>{changeCampRow?.campeonato?.nome ?? "—"}</strong>
            </p>
            <Select value={newCampId} onValueChange={setNewCampId}>
              <SelectTrigger><SelectValue placeholder="Novo campeonato" /></SelectTrigger>
              <SelectContent>
                {campeonatos.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setChangeCampRow(null)}>Cancelar</Button>
              <Button onClick={doChangeCamp}>Guardar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ArbitrosManager;
