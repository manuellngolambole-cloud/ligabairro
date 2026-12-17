import { formatNumero } from "@/utils/formatNumero";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { User, Goal, ShieldAlert, Ban, Shield } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface Props { jogadorId: string | null; onClose: () => void; }

const JogadorDetalhesDialog = ({ jogadorId, onClose }: Props) => {
  const { data, isLoading } = useQuery({
    queryKey: ["jogador-detalhes", jogadorId],
    enabled: !!jogadorId,
    queryFn: async () => {
      const [jog, golos, cartoes, suspensoes] = await Promise.all([
        (supabase as any).from("jogadores").select("*, equipas(id, nome, logotipo_url, bairro, cor_primaria, campeonato_id, campeonatos_publicos(nome))").eq("id", jogadorId).maybeSingle(),
        (supabase as any).from("golos").select("id, tipo, minuto, jogo_id, campeonato_id").eq("jogador_id", jogadorId),
        (supabase as any).from("cartoes").select("id, tipo, minuto, jogo_id, campeonato_id").eq("jogador_id", jogadorId),
        (supabase as any).from("suspensoes").select("id, motivo, jogos_suspensao, jogos_cumpridos, ativa, created_at").eq("jogador_id", jogadorId),
      ]);
      return {
        jogador: jog.data,
        golos: golos.data ?? [],
        cartoes: cartoes.data ?? [],
        suspensoes: suspensoes.data ?? [],
      };
    },
  });

  if (!jogadorId) return null;
  const j = data?.jogador;
  const totalGolos = data?.golos?.length ?? 0;
  const totalPenaltis = data?.golos?.filter((g: any) => g.tipo === "penalti").length ?? 0;
  const totalAG = data?.golos?.filter((g: any) => g.tipo === "autogolo").length ?? 0;
  const amarelos = data?.cartoes?.filter((c: any) => c.tipo === "amarelo").length ?? 0;
  const vermelhos = data?.cartoes?.filter((c: any) => c.tipo === "vermelho").length ?? 0;
  const suspAtivas = data?.suspensoes?.filter((s: any) => s.ativa).length ?? 0;

  return (
    <Dialog open={!!jogadorId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Detalhes do Jogador</DialogTitle>
        </DialogHeader>
        {isLoading || !j ? (
          <p className="py-8 text-center text-sm text-muted-foreground">A carregar...</p>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted sm:h-20 sm:w-20">
                {j.foto_url ? (
                  <img src={j.foto_url} alt={j.nome} className="h-full w-full object-cover" />
                ) : (
                  <User className="h-9 w-9 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-heading text-lg font-bold text-foreground sm:text-xl">
                  {j.nome} {j.is_capitao && <Badge className="ml-1 align-middle">Capitão</Badge>}
                </h3>
                <p className="text-sm text-muted-foreground">
                  #{formatNumero(j.numero)} · {j.posicao ?? "Sem posição"}
                </p>
                {j.equipas && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <Shield className="h-3 w-3" />
                    {j.equipas.nome}
                    {j.equipas.campeonatos_publicos?.nome && <> · {j.equipas.campeonatos_publicos.nome}</>}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[
                { label: "Golos", value: totalGolos, icon: Goal },
                { label: "Amarelos", value: amarelos, icon: ShieldAlert },
                { label: "Vermelhos", value: vermelhos, icon: ShieldAlert },
                { label: "Penáltis", value: totalPenaltis, icon: Goal },
                { label: "Autogolos", value: totalAG, icon: Goal },
                { label: "Suspensões ativas", value: suspAtivas, icon: Ban },
              ].map(s => (
                <div key={s.label} className="rounded-lg border border-border bg-card p-2 text-center sm:p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{s.label}</p>
                  <p className="font-heading text-xl font-bold text-foreground">{s.value}</p>
                </div>
              ))}
            </div>

            {(data?.suspensoes?.length ?? 0) > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Histórico disciplinar</p>
                <div className="space-y-2">
                  {data!.suspensoes.map((s: any) => (
                    <div key={s.id} className="flex items-center justify-between rounded-lg border border-border bg-card p-2 text-sm">
                      <span className="truncate">{s.motivo}</span>
                      <Badge variant={s.ativa ? "destructive" : "outline"}>
                        {s.jogos_cumpridos}/{s.jogos_suspensao}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default JogadorDetalhesDialog;
