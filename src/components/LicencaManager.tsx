import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Plus, Loader2 } from "lucide-react";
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

const PLANOS: Record<string, { admins: number; equipas: number }> = {
  basico: { admins: 2, equipas: 12 },
  standard: { admins: 4, equipas: 20 },
  premium: { admins: 10, equipas: 32 },
};

const LicencaManager = () => {
  const { toast } = useToast();
  const { data: campeonatos = [] } = useCampeonatos();
  const [licencas, setLicencas] = useState<Licenca[]>([]);
  const [loading, setLoading] = useState(false);
  const [campeonatoId, setCampeonatoId] = useState("");
  const [userId, setUserId] = useState("");
  const [dataInicio, setDataInicio] = useState(new Date().toISOString().slice(0, 10));
  const [dataFim, setDataFim] = useState(
    new Date(Date.now() + 1000 * 60 * 60 * 24 * 90).toISOString().slice(0, 10)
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

  // When campeonato changes, prefill user_id with criado_por
  useEffect(() => {
    if (!campeonatoId) return;
    const c: any = campeonatos.find((x: any) => x.id === campeonatoId);
    if (c?.criado_por) setUserId(c.criado_por);
  }, [campeonatoId, campeonatos]);

  const handleCreate = async () => {
    if (!campeonatoId || !userId || !dataFim) {
      toast({ title: "Preencha campeonato, utilizador e data fim", variant: "destructive" });
      return;
    }
    setSaving(true);
    const limits = PLANOS[plano];
    const { error } = await supabase.from("licencas" as any).insert({
      campeonato_id: campeonatoId,
      user_id: userId,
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
    setCampeonatoId(""); setUserId("");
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

  return (
    <div className="space-y-6">
      <div className="stat-card">
        <h3 className="mb-4 font-heading text-lg font-bold text-foreground flex items-center gap-2">
          <Plus className="h-5 w-5" /> Nova Licença
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label>Campeonato</Label>
            <Select value={campeonatoId} onValueChange={setCampeonatoId}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Selecionar" /></SelectTrigger>
              <SelectContent>
                {campeonatos.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>User ID (titular)</Label>
            <Input className="mt-1" value={userId} onChange={e => setUserId(e.target.value)} placeholder="uuid do utilizador" />
          </div>
          <div>
            <Label>Plano</Label>
            <Select value={plano} onValueChange={(v: any) => setPlano(v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="basico">Básico</SelectItem>
                <SelectItem value="standard">Standard</SelectItem>
                <SelectItem value="premium">Premium</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Data de início</Label>
            <Input className="mt-1" type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)} />
          </div>
          <div>
            <Label>Data de fim</Label>
            <Input className="mt-1" type="date" value={dataFim} onChange={e => setDataFim(e.target.value)} />
          </div>
          <div className="flex items-end">
            <Button onClick={handleCreate} disabled={saving} className="w-full gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Criar
            </Button>
          </div>
        </div>
      </div>

      <div className="stat-card">
        <h3 className="mb-4 font-heading text-lg font-bold text-foreground">Licenças Ativas</h3>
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
