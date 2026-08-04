import { Link } from "react-router-dom";
import { Trophy, Crown } from "lucide-react";
import type { CampeaoInfo } from "@/lib/campeao";

interface Props {
  campeao: CampeaoInfo;
  campeonatoNome?: string;
  epoca?: string | null;
  compact?: boolean;
}

const CampeaoDestaque = ({ campeao, campeonatoNome, epoca, compact }: Props) => (
  <div className="relative overflow-hidden rounded-2xl border border-sport-gold/40 bg-gradient-to-r from-sport-dark via-sport-dark/95 to-primary/40 p-5 sm:p-6 card-shadow">
    <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-sport-gold/20 blur-2xl animate-float-slow" />
    <div className="relative flex flex-wrap items-center gap-4">
      <div className="relative">
        {campeao.logotipo_url ? (
          <img
            src={campeao.logotipo_url}
            alt={`Logótipo do campeão ${campeao.nome}`}
            className="h-16 w-16 rounded-full border-2 border-sport-gold object-cover sm:h-20 sm:w-20"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-sport-gold bg-primary/20 font-heading text-2xl font-bold text-primary-foreground sm:h-20 sm:w-20">
            {campeao.nome.charAt(0)}
          </div>
        )}
        <Crown className="absolute -top-3 left-1/2 h-6 w-6 -translate-x-1/2 text-sport-gold animate-float-slow" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-sport-gold">
          <Trophy className="h-3.5 w-3.5" /> Campeão{epoca ? ` ${epoca}` : ""}
        </p>
        <h3 className="truncate font-heading text-2xl font-bold text-primary-foreground sm:text-3xl">
          {campeao.nome}
        </h3>
        <p className="text-sm text-primary-foreground/70">
          {campeonatoNome ? `${campeonatoNome} · ` : ""}{campeao.motivo}
        </p>
        {campeao.final && (
          <p className="mt-1 text-xs text-primary-foreground/60">
            Final: {campeao.final.casa} {campeao.final.placar} {campeao.final.fora}
          </p>
        )}
      </div>

      {!compact && (
        <Link
          to={`/liga/${campeao.campeonato_id}`}
          className="rounded-lg border border-sport-gold/60 px-4 py-2 text-sm font-semibold text-sport-gold transition-colors hover:bg-sport-gold hover:text-sport-dark"
        >
          Ver campeonato
        </Link>
      )}
    </div>
  </div>
);

export default CampeaoDestaque;
