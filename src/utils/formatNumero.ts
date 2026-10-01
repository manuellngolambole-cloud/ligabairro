/** Formata o número da camisola: 0 -> "00", 1-9 sem zero à esquerda, 10+ normal. */
export const formatNumero = (n: number | null | undefined): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  if (n === 0) return "00";
  return String(n);
};
