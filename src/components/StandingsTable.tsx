const TeamLogo = ({ url, nome }: { url?: string | null; nome: string }) => (
  url ? (
    <img src={url} alt={nome} loading="lazy" className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-border sm:h-7 sm:w-7" />
  ) : (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-heading text-[10px] font-bold text-primary ring-1 ring-border sm:h-7 sm:w-7 sm:text-xs">
      {nome?.slice(0, 2).toUpperCase()}
    </span>
  )
);

const StandingsTable = ({ rows, title, logos }: { rows: any[]; title?: string; logos?: Record<string, string | null> }) => (
  <div className="rounded-xl border border-border card-shadow overflow-hidden">
    {title && (
      <div className="border-b border-border bg-muted/40 px-3 py-2 font-heading text-sm font-bold uppercase tracking-wider text-foreground">
        {title}
      </div>
    )}
    <div className="overflow-x-auto no-scrollbar">
      <table className="w-full text-[11px] sm:text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            <th className="sticky left-0 z-10 bg-muted px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-3 sm:text-xs">#</th>
            <th className="sticky left-[1.9rem] z-10 bg-muted px-1.5 py-2 text-left font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:left-[2.6rem] sm:px-3 sm:text-xs">Equipa</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-foreground sm:px-2.5 sm:text-xs">Pts</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:text-xs">J</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:text-xs">V</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:text-xs">E</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:text-xs">D</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:text-xs">GM</th>
            <th className="px-1.5 py-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:text-xs">GS</th>
            <th className="px-1.5 py-2 pr-2 text-center font-heading text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:px-2.5 sm:pr-3 sm:text-xs">GD</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t: any, i: number) => (
            <tr key={t.equipa_id} className={`border-b border-border transition-colors hover:bg-muted/30 ${i === 0 ? "bg-primary/5" : "bg-card"}`}>
              <td className={`sticky left-0 z-10 px-1.5 py-1.5 text-center sm:px-3 sm:py-2.5 ${i === 0 ? "bg-primary/5" : "bg-card"}`}>
                <span className={`mx-auto flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold sm:h-6 sm:w-6 sm:text-xs ${i === 0 ? "bg-sport-gold text-sport-dark" : i < 3 ? "bg-primary/10 text-primary" : "text-muted-foreground"}`}>{i + 1}</span>
              </td>
              <td className={`sticky left-[1.9rem] z-10 px-1.5 py-1.5 sm:left-[2.6rem] sm:px-3 sm:py-2.5 ${i === 0 ? "bg-primary/5" : "bg-card"}`}>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <TeamLogo url={logos?.[t.equipa_id]} nome={t.nome} />
                  <span className="max-w-[7.5rem] truncate font-semibold text-foreground sm:max-w-none">{t.nome}</span>
                </div>
              </td>
              <td className="px-1.5 py-1.5 text-center font-heading text-sm font-bold text-foreground sm:px-2.5 sm:py-2.5 sm:text-lg">{t.pontos}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums text-muted-foreground sm:px-2.5 sm:py-2.5">{t.jogos}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums text-muted-foreground sm:px-2.5 sm:py-2.5">{t.vitorias}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums text-muted-foreground sm:px-2.5 sm:py-2.5">{t.empates}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums text-muted-foreground sm:px-2.5 sm:py-2.5">{t.derrotas}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums text-muted-foreground sm:px-2.5 sm:py-2.5">{t.golos_marcados}</td>
              <td className="px-1.5 py-1.5 text-center tabular-nums text-muted-foreground sm:px-2.5 sm:py-2.5">{t.golos_sofridos}</td>
              <td className="px-1.5 py-1.5 pr-2 text-center tabular-nums font-medium text-foreground sm:px-2.5 sm:pr-3 sm:py-2.5">{t.saldo_golos > 0 ? `+${t.saldo_golos}` : t.saldo_golos}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

export default StandingsTable;
