const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

/**
 * Format an ISO date string as "04 de Junho de 2026" (pt-AO).
 */
export function formatDate(d?: string | null): string {
  if (!d) return "";
  try {
    const date = new Date(d.length === 10 ? d + "T12:00:00" : d);
    if (isNaN(date.getTime())) return d;
    const dd = String(date.getDate()).padStart(2, "0");
    const mes = MESES[date.getMonth()];
    const yy = date.getFullYear();
    return `${dd} de ${mes} de ${yy}`;
  } catch {
    return d;
  }
}

/** Short variant: "04/06/2026". */
export function formatDateShort(d?: string | null): string {
  if (!d) return "";
  try {
    const date = new Date(d.length === 10 ? d + "T12:00:00" : d);
    if (isNaN(date.getTime())) return d;
    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    return `${dd}/${mm}/${date.getFullYear()}`;
  } catch {
    return d;
  }
}

/** Format a "YYYY-MM" key as "Junho de 2026". */
export function formatMonth(key: string): string {
  try {
    const [y, m] = key.split("-");
    const idx = Math.max(0, Math.min(11, (+m) - 1));
    return `${MESES[idx]} de ${y}`;
  } catch {
    return key;
  }
}
