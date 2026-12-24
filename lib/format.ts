/** 数値を見やすく表示する（小数は最大3桁） */
export function fmt(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "-";
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 1000) / 1000);
}

export function withUnit(n: number | null | undefined, unit: string): string {
  const s = fmt(n);
  return s === "-" ? s : `${s} ${unit}`;
}

/** PFCのカロリー比率（%） */
export function pfcRatio(p: number, f: number, c: number) {
  const pk = p * 4;
  const fk = f * 9;
  const ck = c * 4;
  const total = pk + fk + ck;
  if (total <= 0) return null;
  return {
    p: Math.round((pk / total) * 1000) / 10,
    f: Math.round((fk / total) * 1000) / 10,
    c: Math.round((ck / total) * 1000) / 10,
  };
}
