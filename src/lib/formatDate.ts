/**
 * Format an ISO date string (YYYY-MM-DD) as month/day/year (MM/DD/YYYY).
 */
export function formatDate(d?: string | null): string {
  if (!d) return "";
  try {
    const date = new Date(d.length === 10 ? d + "T12:00:00" : d);
    if (isNaN(date.getTime())) return d;
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    const yy = date.getFullYear();
    return `${mm}/${dd}/${yy}`;
  } catch {
    return d;
  }
}

/** Format month-year for groupings like "10/2026". */
export function formatMonth(key: string): string {
  try {
    const [y, m] = key.split("-");
    return `${String(+m).padStart(2, "0")}/${y}`;
  } catch {
    return key;
  }
}
