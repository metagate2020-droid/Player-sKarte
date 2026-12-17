/** 日本時間の今日の日付（YYYY-MM-DD） */
export function todayJst(): string {
  return toJstDate(new Date());
}

export function toJstDate(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** YYYY-MM-DD に日数を足す */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

export function isValidDate(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/** 2026-12-17 → 12/17 */
export function shortDate(s: string | null | undefined): string {
  if (!s) return "-";
  const [, m, d] = s.split("-");
  return `${Number(m)}/${Number(d)}`;
}

/** 2026-12-17 → 2026/12/17 */
export function fullDate(s: string | null | undefined): string {
  if (!s) return "-";
  return s.replaceAll("-", "/");
}
