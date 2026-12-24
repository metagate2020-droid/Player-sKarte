import Link from "next/link";
import { requirePlayer } from "@/lib/auth";
import { battingRecords, listItems, physicalRecords, pitchingRecords } from "@/lib/data";
import { summarizeBest, type BestSummary, type DayValue } from "@/lib/best";
import { BATTING_FIELDS, PITCHING_FIELDS } from "@/lib/constants";
import { fullDate } from "@/lib/date";
import { fmt, withUnit } from "@/lib/format";

type Row = { key: string; label: string; unit: string; summary: BestSummary | null };

const TREND = {
  up: { label: "改善", cls: "up" },
  same: { label: "維持", cls: "same" },
  down: { label: "低下", cls: "down" },
} as const;

/** ラプソードの1項目を、値が入っている記録だけ取り出す */
function valuesOf<K extends string>(rows: ({ measured_on: string } & Record<K, number | null>)[], key: K): DayValue[] {
  return rows.flatMap((r) => {
    const value = r[key];
    return value === null ? [] : [{ date: r.measured_on, value }];
  });
}

export default async function BestPage() {
  const user = await requirePlayer();
  const [items, physical, pitching, batting] = await Promise.all([
    listItems(),
    physicalRecords(user.id),
    pitchingRecords(user.id),
    battingRecords(user.id),
  ]);

  const groups: { title: string; rows: Row[] }[] = [
    {
      title: "フィジカル",
      rows: items
        .filter((i) => i.is_ranked)
        .map((i) => ({
          key: `item-${i.id}`,
          label: i.name,
          unit: i.unit,
          summary: summarizeBest(
            physical.filter((r) => r.item_id === i.id).map((r) => ({ date: r.measured_on, value: r.value })),
            i.higher_is_better,
          ),
        })),
    },
    {
      title: "ラプソード投手",
      rows: PITCHING_FIELDS.filter((f) => f.ranked).map((f) => ({
        key: f.key,
        label: f.label,
        unit: f.unit,
        summary: summarizeBest(valuesOf(pitching, f.key), true),
      })),
    },
    {
      title: "ラプソード打者",
      rows: BATTING_FIELDS.filter((f) => f.ranked).map((f) => ({
        key: f.key,
        label: f.label,
        unit: f.unit,
        summary: summarizeBest(valuesOf(batting, f.key), true),
      })),
    },
  ];

  return (
    <>
      <h1>自己ベスト</h1>
      <p className="muted">
        自分の記録どうしを比べます。同じ日に複数の記録がある場合は、その日の一番良い記録を使います。
      </p>
      {groups.map((g) => (
        <section key={g.title}>
          <h2>{g.title}</h2>
          {g.rows.length === 0 ? <p className="muted">対象の項目がありません</p> : null}
          <div className="best-list">
            {g.rows.map((r) => (
              <BestCard key={r.key} row={r} />
            ))}
          </div>
        </section>
      ))}
      <p style={{ marginTop: 16 }}>
        <Link href="/records">これまでの記録を見る</Link>
      </p>
    </>
  );
}

function BestCard({ row: { label, unit, summary } }: { row: Row }) {
  if (!summary) {
    return (
      <div className="stat">
        <div className="label">{label}</div>
        <div className="sub">記録なし</div>
      </div>
    );
  }
  const { best, latest, diff, trend, isFirst, isNewBest } = summary;
  return (
    <div className={`stat ${isNewBest ? "new-best" : ""}`}>
      <div className="label">{label}</div>
      <div className="value">{withUnit(best.value, unit)}</div>
      <div className="sub">達成日：{fullDate(best.date)}</div>
      {isNewBest ? <div className="new-best-label">自己ベスト更新</div> : null}
      <div className="sub">
        最新：{withUnit(latest.value, unit)}（{fullDate(latest.date)}）
      </div>
      {isFirst ? (
        <span className="cmp same">初記録</span>
      ) : trend && diff !== null ? (
        <div className="sub">
          前回から {diff > 0 ? "+" : diff === 0 ? "±" : ""}
          {withUnit(diff, unit)} <span className={`cmp ${TREND[trend].cls}`}>{TREND[trend].label}</span>
        </div>
      ) : null}
    </div>
  );
}
