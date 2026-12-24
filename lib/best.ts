/** 1日分の記録 */
export type DayValue = { date: string; value: number };

export type BestSummary = {
  best: DayValue; // 同じ値なら最も早い日
  latest: DayValue;
  /** 前回との差（初回は null） */
  diff: number | null;
  trend: "up" | "same" | "down" | null;
  isFirst: boolean;
  /** 最新の記録が、それより前の自己ベストを上回ったか */
  isNewBest: boolean;
};

/** 記録から自己ベストと前回からの変化を求める。同じ日に複数ある場合は、その日の最も良い値を使う */
export function summarizeBest(records: DayValue[], higherIsBetter: boolean): BestSummary | null {
  const better = (a: number, b: number) => (higherIsBetter ? a > b : a < b);
  const byDay = new Map<string, number>();
  for (const r of records) {
    const cur = byDay.get(r.date);
    if (cur === undefined || better(r.value, cur)) byDay.set(r.date, r.value);
  }
  const days = [...byDay].map(([date, value]) => ({ date, value })).sort((a, b) => a.date.localeCompare(b.date));
  if (days.length === 0) return null;

  const pickBest = (list: DayValue[]) => list.reduce((b, d) => (better(d.value, b.value) ? d : b));
  const latest = days[days.length - 1];
  const earlier = days.slice(0, -1);
  const prev = earlier.at(-1);
  return {
    best: pickBest(days),
    latest,
    diff: prev ? latest.value - prev.value : null,
    trend: !prev ? null : latest.value === prev.value ? "same" : better(latest.value, prev.value) ? "up" : "down",
    isFirst: !prev,
    isNewBest: earlier.length > 0 && better(latest.value, pickBest(earlier).value),
  };
}
