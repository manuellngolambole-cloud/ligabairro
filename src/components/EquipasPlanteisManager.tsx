import { useMemo, useState } from "react";
import { useEquipas, useJogadores } from "@/hooks/useDatabase";
import { EquipaDialog, EditEquipaButton, DeleteEquipaButton } from "@/components/EquipaForm";
import { JogadorDialog, EditJogadorButton, DeleteJogadorButton } from "@/components/JogadorForm";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatNumero } from "@/utils/formatNumero";
import { ChevronDown, Search, Shield, User } from "lucide-react";
import CsvImportDialog from "@/components/CsvImportDialog";

/** Gestão global (painel administrativo) de equipas e respetivos plantéis. */
const EquipasPlanteisManager = () => {
  const { data: equipas = [] } = useEquipas();
  const { data: jogadores = [] } = useJogadores();
  const [busca, setBusca] = useState("");
  const [aberta, setAberta] = useState<string | null>(null);

  const lista = useMemo(() => {
    const q = busca.toLowerCase();
    return (equipas as any[]).filter((e) => !q || e.nome?.toLowerCase().includes(q) || e.bairro?.toLowerCase().includes(q));
  }, [equipas, busca]);

  const porEquipa = useMemo(() => {
    const m: Record<string, any[]> = {};
    (jogadores as any[]).forEach((j) => (m[j.equipa_id] ||= []).push(j));
    return m;
  }, [jogadores]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full flex-1 sm:max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar equipa ou bairro..." className="pl-8" />
        </div>
        <Badge variant="secondary">{equipas.length} equipas</Badge>
        <EquipaDialog />
        <CsvImportDialog tipo="equipas" />
        <CsvImportDialog tipo="jogadores" equipas={equipas as any[]} />
      </div>

      {lista.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma equipa.</p>}
      {lista.map((e: any) => {
        const plantel = porEquipa[e.id] ?? [];
        const open = aberta === e.id;
        return (
          <div key={e.id} className="stat-card p-0">
            <div className="flex items-center gap-2 p-3">
              {e.logotipo_url
                ? <img src={e.logotipo_url} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                : <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted"><Shield className="h-4 w-4 text-muted-foreground" /></div>}
              <button className="min-w-0 flex-1 text-left" onClick={() => setAberta(open ? null : e.id)}>
                <p className="truncate text-sm font-semibold text-foreground">{e.nome}</p>
                <p className="truncate text-xs text-muted-foreground">{e.bairro} · {plantel.length} jogadores</p>
              </button>
              <EditEquipaButton equipa={e} />
              <DeleteEquipaButton id={e.id} />
              <button onClick={() => setAberta(open ? null : e.id)} aria-label="Ver plantel" className="p-1 text-muted-foreground">
                <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
              </button>
            </div>
            {open && (
              <div className="border-t border-border p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-muted-foreground">Plantel</span>
                  <div className="flex flex-wrap justify-end gap-2">
                    <CsvImportDialog tipo="jogadores" equipas={[e]} equipaFixaId={e.id} />
                    <JogadorDialog equipas={[e]} defaultEquipaId={e.id} />
                  </div>
                </div>
                <ul className="divide-y divide-border">
                  {plantel.map((j: any) => (
                    <li key={j.id} className="flex items-center gap-2 py-2">
                      <span className="w-8 text-center text-xs tabular-nums text-muted-foreground">{formatNumero(j.numero)}</span>
                      {j.foto_url
                        ? <img src={j.foto_url} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
                        : <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted"><User className="h-3.5 w-3.5 text-muted-foreground" /></div>}
                      <span className="min-w-0 flex-1 truncate text-sm text-foreground">{j.nome}{j.is_capitao ? " (C)" : ""}</span>
                      <span className="hidden text-xs text-muted-foreground sm:inline">{j.posicao}</span>
                      <EditJogadorButton jogador={j} equipas={equipas as any} />
                      <DeleteJogadorButton id={j.id} />
                    </li>
                  ))}
                  {!plantel.length && <li className="py-4 text-center text-sm text-muted-foreground">Sem jogadores.</li>}
                </ul>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default EquipasPlanteisManager;
