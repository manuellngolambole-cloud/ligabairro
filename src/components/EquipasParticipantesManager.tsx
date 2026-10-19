import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useGrupos } from "@/hooks/useGrupos";
import {
  useEquipasGlobais,
  useInscricoes,
  useInscreverEquipas,
  useRemoverInscricao,
  useDefinirGrupoInscricao,
} from "@/hooks/useEquipasCampeonato";
import { EquipaDialog, EditEquipaButton } from "@/components/EquipaForm";
import { Users, X, Search } from "lucide-react";
import CsvImportDialog from "@/components/CsvImportDialog";

interface Props {
  campeonatoId: string;
  /** Número de equipas definido na configuração da edição. */
  numEquipas?: number | null;
  readOnly?: boolean;
}

const EquipasParticipantesManager = ({ campeonatoId, numEquipas, readOnly }: Props) => {
  const { toast } = useToast();
  const [busca, setBusca] = useState("");
  const [seleccao, setSeleccao] = useState<string[]>([]);
  const { data: todas = [] } = useEquipasGlobais();
  const { data: inscricoes = [] } = useInscricoes(campeonatoId);
  const { data: grupos = [] } = useGrupos(campeonatoId);
  const inscrever = useInscreverEquipas();
  const remover = useRemoverInscricao();
  const definirGrupo = useDefinirGrupoInscricao();

  const inscritasIds = useMemo(() => new Set(inscricoes.map((i: any) => i.equipa_id)), [inscricoes]);
  const disponiveis = useMemo(
    () =>
      (todas as any[]).filter(
        (e) => !inscritasIds.has(e.id) && e.nome?.toLowerCase().includes(busca.toLowerCase())
      ),
    [todas, inscritasIds, busca]
  );

  const toggle = (id: string) =>
    setSeleccao((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const handleInscrever = async () => {
    if (!seleccao.length) return;
    if (numEquipas && inscricoes.length + seleccao.length > numEquipas) {
      toast({
        title: `Limite de ${numEquipas} equipas`,
        description: "Reduza a seleção ou aumente o número de equipas da edição.",
        variant: "destructive",
      });
      return;
    }
    try {
      await inscrever.mutateAsync({ campeonato_id: campeonatoId, equipa_ids: seleccao });
      setSeleccao([]);
      toast({ title: "Equipas inscritas na edição!" });
    } catch (e: any) {
      toast({ title: "Erro", description: e.message, variant: "destructive" });
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Inscritas */}
      <div className="rounded-xl border border-border p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-heading text-sm font-bold uppercase tracking-wide">
            <Users className="h-4 w-4 text-primary" /> Equipas da edição
          </h3>
          <Badge variant="secondary">
            {inscricoes.length}
            {numEquipas ? ` / ${numEquipas}` : ""}
          </Badge>
        </div>
        {inscricoes.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Ainda não há equipas inscritas nesta edição.
          </p>
        ) : (
          <ul className="space-y-2">
            {inscricoes.map((i: any) => (
              <li key={i.id} className="flex items-center gap-2 rounded-lg border border-border p-2">
                {i.equipa?.logotipo_url ? (
                  <img src={i.equipa.logotipo_url} alt={`Logótipo de ${i.equipa?.nome}`} className="h-8 w-8 rounded-full object-cover" />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-bold">
                    {i.equipa?.nome?.charAt(0) ?? "?"}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{i.equipa?.nome}</p>
                  <p className="truncate text-xs text-muted-foreground">{i.equipa?.bairro}</p>
                </div>
                {grupos.length > 0 && !readOnly && (
                  <Select
                    value={i.grupo_id ?? "none"}
                    onValueChange={(v) =>
                      definirGrupo.mutate({
                        id: i.id,
                        grupo_id: v === "none" ? null : v,
                        campeonato_id: campeonatoId,
                      })
                    }
                  >
                    <SelectTrigger className="h-8 w-full text-xs sm:w-[120px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Sem grupo</SelectItem>
                      {grupos.map((g: any) => (
                        <SelectItem key={g.id} value={g.id}>{g.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {!readOnly && i.equipa && <EditEquipaButton equipa={i.equipa} />}
                {!readOnly && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive"
                    onClick={() => remover.mutate({ id: i.id, campeonato_id: campeonatoId })}
                    aria-label={`Remover ${i.equipa?.nome} da edição`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Disponíveis */}
      {!readOnly && (
        <div className="rounded-xl border border-border p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-sm font-bold uppercase tracking-wide">Equipas do sistema</h3>
            <div className="flex flex-wrap gap-2">
              <CsvImportDialog tipo="equipas" campeonatoId={campeonatoId} numEquipas={numEquipas} />
              <EquipaDialog />
            </div>
          </div>
          <div className="relative mb-3">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-8" placeholder="Procurar equipa..." value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          <div className="max-h-[320px] space-y-1 overflow-y-auto pr-1">
            {disponiveis.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Sem equipas disponíveis. Crie uma nova equipa no sistema.
              </p>
            ) : (
              disponiveis.map((e: any) => (
                <label key={e.id} className="flex cursor-pointer items-center gap-2 rounded-lg p-2 hover:bg-muted/50">
                  <Checkbox checked={seleccao.includes(e.id)} onCheckedChange={() => toggle(e.id)} />
                  <span className="text-sm font-medium">{e.nome}</span>
                  <span className="text-xs text-muted-foreground">{e.bairro}</span>
                </label>
              ))
            )}
          </div>
          <Button className="mt-3 w-full" disabled={!seleccao.length || inscrever.isPending} onClick={handleInscrever}>
            Adicionar {seleccao.length > 0 ? `${seleccao.length} ` : ""}equipa(s) à edição
          </Button>
        </div>
      )}
    </div>
  );
};

export default EquipasParticipantesManager;
