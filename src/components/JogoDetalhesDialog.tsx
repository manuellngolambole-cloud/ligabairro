import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Goal, Gavel } from "lucide-react";
import { useGolosByJogo, useCartoesByJogo } from "@/hooks/useResultados";
import { formatDate } from "@/lib/formatDate";
import JogadorDetalhesDialog from "./JogadorDetalhesDialog";

interface Props { jogo: any | null; onClose: () => void; }

const JogoDetalhesDialog = ({ jogo, onClose }: Props) => {
  const { data: golos = [] } = useGolosByJogo(jogo?.id);
  const { data: cartoes = [] } = useCartoesByJogo(jogo?.id);
  const [jogadorSel, setJogadorSel] = useState<string | null>(null);
  if (!jogo) return null;

  const golosCasa = golos.filter((g: any) =>
    (g.tipo !== "autogolo" && g.equipa_id === jogo.equipa_casa_id) ||
    (g.tipo === "autogolo" && g.equipa_id === jogo.equipa_fora_id)
  );
  const golosFora = golos.filter((g: any) =>
    (g.tipo !== "autogolo" && g.equipa_id === jogo.equipa_fora_id) ||
    (g.tipo === "autogolo" && g.equipa_id === jogo.equipa_casa_id)
  );

  const renderGolo = (g: any) => (
    <button
      key={g.id}
      type="button"
      onClick={() => g.jogador_id && setJogadorSel(g.jogador_id)}
    className="flex min-w-0 items-center gap-1.5 text-left text-xs hover:underline sm:gap-2 sm:text-sm"
    >
      <Goal className="h-3 w-3 text-primary" />
      <span className="min-w-0 truncate font-medium">{g.jogadores?.nome ?? "—"}</span>
      {g.minuto != null && <span className="text-muted-foreground">{g.minuto}'</span>}
      {g.tipo === "autogolo" && <Badge variant="destructive" className="text-[10px] h-4">AG</Badge>}
      {g.tipo === "penalti" && <Badge variant="outline" className="text-[10px] h-4">P</Badge>}
    </button>
  );

  return (
    <Dialog open={!!jogo} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Detalhes do Jogo</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-muted/30 p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 flex-1 text-right text-xs font-semibold sm:text-sm">{jogo.equipa_casa?.nome}</p>
              <p className="shrink-0 font-heading text-2xl font-bold tabular-nums sm:mx-4 sm:text-3xl">
                {jogo.resultado_casa ?? "-"} : {jogo.resultado_fora ?? "-"}
              </p>
              <p className="min-w-0 flex-1 text-left text-xs font-semibold sm:text-sm">{jogo.equipa_fora?.nome}</p>
            </div>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Jornada {jogo.jornada} • {formatDate(jogo.data)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Casa</p>
              {golosCasa.length === 0 ? <p className="text-xs italic text-muted-foreground">—</p> : golosCasa.map(renderGolo)}
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Fora</p>
              {golosFora.length === 0 ? <p className="text-xs italic text-muted-foreground">—</p> : golosFora.map(renderGolo)}
            </div>
          </div>

          {cartoes.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Cartões</p>
              <div className="flex flex-wrap gap-2">
                {cartoes.map((c: any) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => c.jogador_id && setJogadorSel(c.jogador_id)}
                  >
                    <Badge variant="outline" className={`gap-1 ${c.tipo === "vermelho" ? "border-destructive text-destructive" : "border-yellow-500 text-yellow-700 dark:text-yellow-500"}`}>
                      <span className={`inline-block h-3 w-2 rounded-sm ${c.tipo === "vermelho" ? "bg-destructive" : "bg-yellow-500"}`} />
                      {c.jogadores?.nome} {c.minuto != null ? `${c.minuto}'` : ""} ({c.equipas?.nome})
                    </Badge>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 border-t border-border pt-3 text-sm text-muted-foreground">
            <Gavel className="h-4 w-4" />
            Árbitro: <span className="font-medium text-foreground">{jogo.arbitro?.nome ?? "—"}</span>
          </div>
        </div>
        <JogadorDetalhesDialog jogadorId={jogadorSel} onClose={() => setJogadorSel(null)} />
      </DialogContent>
    </Dialog>
  );
};

export default JogoDetalhesDialog;
