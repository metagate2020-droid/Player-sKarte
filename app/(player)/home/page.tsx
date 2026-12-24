import Link from "next/link";
import { requirePlayer } from "@/lib/auth";
import {
  battingRecords,
  conditionOn,
  listItems,
  mealOn,
  mobilityRecords,
  physicalRecords,
  pitchingRecords,
} from "@/lib/data";
import { addDays, fullDate, todayJst } from "@/lib/date";
import { BATTING_FIELDS, MOBILITY_INTERVAL_DAYS, PITCHING_FIELDS } from "@/lib/constants";
import { summarizeBest } from "@/lib/best";
import { fmt, withUnit } from "@/lib/format";

export default async function HomePage() {
  const user = await requirePlayer();
  const today = todayJst();
  const [condition, meal, mobility, items, physical, pitching, batting] = await Promise.all([
    conditionOn(user.id, today),
    mealOn(user.id, today),
    mobilityRecords(user.id, 1),
    listItems(),
    physicalRecords(user.id),
    pitchingRecords(user.id),
    battingRecords(user.id),
  ]);
  const lastMobility = mobility[0]?.checked_on ?? null;
  const nextMobility = lastMobility ? addDays(lastMobility, MOBILITY_INTERVAL_DAYS) : null;
  const mobilityDue = !nextMobility || nextMobility <= today;

  const physicalSummary = items
    .map((i) => {
      const rs = physical.filter((r) => r.item_id === i.id);
      if (rs.length === 0) return null;
      const summary = i.is_ranked
        ? summarizeBest(rs.map((r) => ({ date: r.measured_on, value: r.value })), i.higher_is_better)
        : null;
      return { item: i, latest: rs[0], best: summary?.best.value };
    })
    .filter((x) => x !== null);

  return (
    <>
      <h1>{user.name}さんのカルテ</h1>
      <p className="muted">今日：{fullDate(today)}</p>

      <h2>今日の入力</h2>
      <div className="grid">
        <div className="stat">
          <div className="label">体調</div>
          <div className="value">
            {condition ? <span className="badge ok">入力済み</span> : <span className="badge ng">未入力</span>}
          </div>
          {!condition && (
            <Link href="/condition" className="btn small" style={{ marginTop: 8 }}>
              体調を入力する
            </Link>
          )}
        </div>
        <div className="stat">
          <div className="label">食事</div>
          <div className="value">
            {meal ? <span className="badge ok">入力済み</span> : <span className="badge ng">未入力</span>}
          </div>
          {!meal && (
            <Link href="/meal" className="btn small" style={{ marginTop: 8 }}>
              食事を入力する
            </Link>
          )}
        </div>
        <div className="stat">
          <div className="label">可動域チェック（2週間に1回）</div>
          <div className="sub">前回：{lastMobility ? fullDate(lastMobility) : "未実施"}</div>
          <div className="sub">次回の目安：{nextMobility ? fullDate(nextMobility) : "今すぐ"}</div>
          {mobilityDue && (
            <>
              <div>
                <span className="badge alert">チェック時期です</span>
              </div>
              <Link href="/mobility" className="btn small" style={{ marginTop: 8 }}>
                チェックする
              </Link>
            </>
          )}
        </div>
      </div>

      <h2>フィジカル測定（最新・自己ベスト）</h2>
      {physicalSummary.length === 0 ? (
        <p className="muted">まだ測定記録がありません</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>項目</th>
                <th className="num">最新</th>
                <th className="num">自己ベスト</th>
              </tr>
            </thead>
            <tbody>
              {physicalSummary.map((s) => (
                <tr key={s.item.id}>
                  <td className="wrap">{s.item.name}</td>
                  <td className="num">
                    {withUnit(s.latest.value, s.item.unit)}
                    <div className="hint">{fullDate(s.latest.measured_on)}</div>
                  </td>
                  <td className="num">{withUnit(s.best, s.item.unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>ラプソード（最新）</h2>
      {pitching.length === 0 && batting.length === 0 ? (
        <p className="muted">まだ記録がありません（ラプソードを使う人だけ入力してください）</p>
      ) : (
        <div className="grid">
          {pitching[0] ? (
            <div className="stat">
              <div className="label">
                投手（{fullDate(pitching[0].measured_on)}）
              </div>
              {PITCHING_FIELDS.map((f) => (
                <div key={f.key} className="small">
                  {f.label}：<strong>{fmt(pitching[0][f.key])}</strong> {pitching[0][f.key] !== null ? f.unit : ""}
                </div>
              ))}
            </div>
          ) : null}
          {batting[0] ? (
            <div className="stat">
              <div className="label">
                打者（{fullDate(batting[0].measured_on)}）
              </div>
              {BATTING_FIELDS.map((f) => (
                <div key={f.key} className="small">
                  {f.label}：<strong>{fmt(batting[0][f.key])}</strong> {batting[0][f.key] !== null ? f.unit : ""}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )}

      <h2>メニュー</h2>
      <div className="menu-grid">
        <Link href="/condition">体調入力</Link>
        <Link href="/meal">食事入力</Link>
        <Link href="/mobility">可動域チェック</Link>
        <Link href="/physical">フィジカル入力</Link>
        <Link href="/rapsodo">ラプソード入力</Link>
        <Link href="/records">自分の記録</Link>
        <Link href="/best">自己ベスト</Link>
      </div>
    </>
  );
}
