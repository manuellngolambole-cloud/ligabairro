export interface PlayerRegistration<TPlayer extends object> {
  jogador: TPlayer | null;
  equipa_id: string;
}

export function obterPlantelPublico<TPlayer extends object>(inscricoes: PlayerRegistration<TPlayer>[]) {
  return inscricoes.flatMap(({ jogador, equipa_id }) =>
    jogador ? [{ ...jogador, equipa_id }] : [],
  );
}