import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ShieldCheck, ShieldAlert, ShieldX, Lock } from "lucide-react";

interface Licenca {
  id: string;
  campeonato_id: string;
  data_inicio: string;
  data_fim: string;
  status: string;
  plano: string;
}

interface Props {
  campeonatoId: string;
  compact?: boolean;
}

const daysBetween = (a: Date, b: Date) =>
  Math.ceil((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));

const LicencaStatusCard = ({ campeonatoId, compact }: Props) => {
  const [licenca, setLicenca] = useState<Licenca | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    supabase
      .from("licencas" as any)
      .select("*")
      .eq("campeonato_id", campeonatoId)
      .order("data_fim", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }: any) => {
        if (active) {
          setLicenca(data ?? null);
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [campeonatoId]);

  if (loading) return null;

  if (!licenca) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive flex items-center gap-3">
        <ShieldX className="h-5 w-5 shrink-0" />
        <div>
          <p className="font-semibold text-sm">Sem licença atribuída</p>
          <p className="text-xs opacity-80">Contacte o SuperAdministrador para ativar este campeonato.</p>
        </div>
      </div>
    );
  }

  const today = new Date();
  const fim = new Date(licenca.data_fim);
  const remaining = daysBetween(today, fim);
  const expired = remaining < 0 || licenca.status !== "ativa";

  let bar = "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  let icon = <ShieldCheck className="h-5 w-5 shrink-0" />;
  let label = `Licença ativa — ${remaining} dias restantes`;

  if (expired) {
    bar = "border-destructive/40 bg-destructive/10 text-destructive";
    icon = <Lock className="h-5 w-5 shrink-0" />;
    label = "Campeonato Encerrado — licença expirada";
  } else if (remaining < 7) {
    bar = "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300";
    icon = <ShieldAlert className="h-5 w-5 shrink-0" />;
    label = `Crítico — expira em ${remaining} dias`;
  } else if (remaining < 15) {
    bar = "border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-300";
    icon = <ShieldAlert className="h-5 w-5 shrink-0" />;
    label = `Atenção — expira em ${remaining} dias`;
  } else if (remaining < 30) {
    bar = "border-yellow-500/40 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300";
    icon = <ShieldAlert className="h-5 w-5 shrink-0" />;
    label = `Renovar em breve — ${remaining} dias`;
  }

  return (
    <div className={`rounded-xl border ${bar} p-4 flex items-center gap-3`}>
      {icon}
      <div className="flex-1">
        <p className="font-semibold text-sm">{label}</p>
        {!compact && (
          <p className="text-xs opacity-80">
            Plano <span className="font-medium uppercase">{licenca.plano}</span> • {licenca.data_inicio} → {licenca.data_fim}
          </p>
        )}
      </div>
    </div>
  );
};

export default LicencaStatusCard;
