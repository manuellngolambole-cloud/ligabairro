import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useArbitros } from "@/hooks/useDatabase";
import { useArbitragem, useInscreverArbitros, useAtualizarArbitragem, useRemoverArbitragem } from "@/hooks/useInscricoesPessoas";
import { ArbitroDialog, EditArbitroButton } from "@/components/ArbitroForm";
import { Gavel, Search, User, X } from "lucide-react";

const FUNCOES: Record<string, string> = {
  principal: "Árbitro Principal",
  auxiliar: "Árbitro Auxiliar",
  quarto: "4.º Árbitro",
  var: "VAR",
};

const ArbitragemManager = ({ campeonatoId }: { campeonatoId: string }) => {
  const { toast } = useToast();
  const [busca, setBusca] = useState("");
  const [seleccao, setSeleccao] = useState<string[]>([]);
  const { data: todos = [] } = useArbitros();
  const { data: inscritos = [] } = useArbitragem(campeonatoId);
  const inscrever = useInscreverArbitros();
  const atualizar = useAtualizarArbitragem();
  const remover = useRemoverArbitragem();

  const inscritosIds = useMemo(() => new Set(inscritos.map((i: any) => i.arbitro_id)), [inscritos]);
  const disponiveis = useMemo(
    () => (todos as any[]).filter((a) => !inscritosIds.has(a.id) && a.nome?.toLowerCase().includes(busca.toLowerCase())),
    [todos, inscritosIds, busca]
  );

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast({ title: ok }); }
    catch (e: any) { toast({ title: "Erro", description: e.message, variant: "destructive" }); }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="stat-card p-3 sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-heading text-base font-bold text-foreground sm:text-lg">
            <Gavel className="h-5 w-5" /> Arbitragem do campeonato
          </h3>
          <Badge variant="secondary">{inscritos.length}</Badge>
        </div>
        {inscritos.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Nenhum árbitro nesta edição.</p>
        ) : (
          <ul className="divide-y divide-border">
            {inscritos.map((i: any) => (
              <li key={i.id} className="flex items-center gap-2 py-2">
                {i.arbitro?.foto_url ? (
                  <img src={i.arbitro.foto_url} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
                ) : (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted"><User className="h-4 w-4 text-muted-foreground" /></div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{i.arbitro?.nome}</p>
                  <p className="truncate text-xs text-muted-foreground">{i.arbitro?.telefone || i.arbitro?.estado}</p>
                </div>
                <Select value={i.funcao ?? "principal"} onValueChange={(v) => run(() => atualizar.mutateAsync({ id: i.id, funcao: v }), "Função atualizada")}>
                  <SelectTrigger className="h-8 w-[110px] text-xs sm:w-[150px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(FUNCOES).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
                {i.arbitro && <EditArbitroButton arbitro={i.arbitro} />}
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" title="Retirar da edição"
                  onClick={() => confirm("Retirar este árbitro do campeonato?") && run(() => remover.mutateAsync(i.id), "Árbitro retirado")}>
                  <X className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="stat-card p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-base font-bold text-foreground sm:text-lg">Árbitros da plataforma</h3>
          <ArbitroDialog defaultCampeonatoId={campeonatoId} />
        </div>
        <div className="relative mb-3">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar árbitro..." className="pl-8" />
        </div>
        <ul className="max-h-[360px] divide-y divide-border overflow-y-auto">
          {disponiveis.map((a: any) => (
            <li key={a.id} className="flex items-center gap-2 py-2">
              <Checkbox checked={seleccao.includes(a.id)} onCheckedChange={() => setSeleccao((s) => s.includes(a.id) ? s.filter((x) => x !== a.id) : [...s, a.id])} />
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">{a.nome}</span>
              <span className="text-xs text-muted-foreground">{FUNCOES[a.funcao] ?? ""}</span>
            </li>
          ))}
          {disponiveis.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">Sem árbitros disponíveis.</li>}
        </ul>
        <Button className="mt-3 w-full" disabled={!seleccao.length || inscrever.isPending}
          onClick={() => run(async () => { await inscrever.mutateAsync({ campeonato_id: campeonatoId, arbitro_ids: seleccao, funcao: "principal" }); setSeleccao([]); }, "Árbitros adicionados")}>
          Adicionar à arbitragem ({seleccao.length})
        </Button>
      </div>
    </div>
  );
};

export default ArbitragemManager;
