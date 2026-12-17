import { fmt } from "@/lib/format";
import { shortDate } from "@/lib/date";

/** 推移を表すシンプルな折れ線グラフ（SVG） */
export function LineChart({ points, unit }: { points: { date: string; value: number }[]; unit: string }) {
  if (points.length === 0) return <p className="muted">まだ記録がありません</p>;
  const data = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const W = 420;
  const H = 220;
  const pad = { l: 44, r: 14, t: 14, b: 32 };
  const values = data.map((d) => d.value);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const span = max - min;
  min -= span * 0.1;
  max += span * 0.1;
  const x = (i: number) => pad.l + (data.length === 1 ? (W - pad.l - pad.r) / 2 : (i * (W - pad.l - pad.r)) / (data.length - 1));
  const y = (v: number) => pad.t + ((max - v) * (H - pad.t - pad.b)) / (max - min);
  const ticks = [0, 0.5, 1].map((r) => min + (max - min) * r);
  const labelEvery = Math.ceil(data.length / 6);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={`推移グラフ（${unit}）`}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#e6e6ea" />
          <text x={pad.l - 6} y={y(t) + 4} fontSize="13" textAnchor="end" fill="#5f6668">
            {fmt(t)}
          </text>
        </g>
      ))}
      <polyline
        fill="none"
        stroke="#00bec1"
        strokeWidth="2.5"
        points={data.map((d, i) => `${x(i)},${y(d.value)}`).join(" ")}
      />
      {data.map((d, i) => (
        <g key={d.date + i}>
          <circle cx={x(i)} cy={y(d.value)} r="4.5" fill="#00bec1">
            <title>{`${d.date}：${fmt(d.value)} ${unit}`}</title>
          </circle>
          {i % labelEvery === 0 || i === data.length - 1 ? (
            <text x={x(i)} y={H - 12} fontSize="13" textAnchor="middle" fill="#5f6668">
              {shortDate(d.date)}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}
