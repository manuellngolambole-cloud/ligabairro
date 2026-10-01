/** Formata o número da camisola com dois dígitos (0 -> "00", 7 -> "07", 10 -> "10", 100+ -> "100"). */
export const formatNumero = (n: number | null | undefined): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return n < 100 ? String(n).padStart(2, "0") : String(n);
};
