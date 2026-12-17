import Link from "next/link";
import {
  battingRecords,
  conditionRecords,
  listItems,
  mealRecords,
  mobilityRecords,
  physicalRanksFor,
  physicalRecords,
  pitchingRecords,
} from "@/lib/data";
import { BATTING_FIELDS, FATIGUE_LABEL, MOBILITY_BOOL_ITEMS, PITCHING_FIELDS } from "@/lib/constants";
import { fullDate } from "@/lib/date";
import { fmt, pfcRatio, withUnit } from "@/lib/format";
import { withQuery } from "@/lib/form";
import { LineChart } from "./LineChart";
import { KarteTabs } from "./KarteTabs";
import { MobilityCompare } from "./MobilityCompare";
import { deleteOwnRecord } from "@/actions/player";
import { deleteStaffRecord, updateBatting, updatePhysical, updatePitching } from "@/actions/staff";

export const KARTE_TABS = [
  { key: "physical", label: "フィジカル" },
  { key: "pitching", label: "ラプソード投手" },
  { key: "batting", label: "ラプソード打者" },
  { key: "condition", label: "体調" },
  { key: "meal", label: "食事" },
  { key: "mobility", label: "可動域" },
] as const;

type Props = {
  userId: number;
  tab: string;
  itemParam?: string;
  basePath: string; // "/records" または "/staff/players/12"
  mode: "player" | "staff";
};

/** 1選手分のカルテ（S14・S21で共通利用） */
export async function KarteView({ userId, tab, itemParam, basePath, mode }: Props) {
  const current = KARTE_TABS.some((t) => t.key === tab) ? tab : "physical";
  const link = (key: string) => withQuery(basePath, { tab: key });
  const returnTo = withQuery(basePath, { tab: current, item: itemParam });

  return (
    <div>
      <KarteTabs current={current} tabs={KARTE_TABS.map((t) => ({ ...t, href: link(t.key) }))} />
      {current === "physical" && <PhysicalTab {...{ userId, itemParam, basePath, mode, returnTo }} />}
      {current === "pitching" && <PitchingTab {...{ userId, mode, returnTo }} />}
      {current === "batting" && <BattingTab {...{ userId, mode, returnTo }} />}
      {current === "condition" && <ConditionTab {...{ userId, mode }} />}
      {current === "meal" && <MealTab {...{ userId, mode }} />}
      {current === "mobility" && <MobilityTab {...{ userId, mode }} />}
    </div>
  );
}

function DeleteOwn({ kind, id }: { kind: string; id: number }) {
  return (
    <form action={deleteOwnRecord}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="btn danger small">削除</button>
    </form>
  );
}

function DeleteStaff({ kind, id, returnTo }: { kind: string; id: number; returnTo: string }) {
  return (
    <form action={deleteStaffRecord}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <button type="submit" className="btn danger small">削除</button>
    </form>
  );
}

async function PhysicalTab({
  userId,
  itemParam,
  basePath,
  mode,
  returnTo,
}: {
  userId: number;
  itemParam?: string;
  basePath: string;
  mode: "player" | "staff";
  returnTo: string;
}) {
  const [items, records, ranks] = await Promise.all([listItems(false), physicalRecords(userId), physicalRanksFor(userId)]);
  const activeItems = items.filter((i) => i.is_active);
  const itemMap = new Map(items.map((i) => [i.id, i]));
  if (records.length === 0) return <p className="muted">フィジカル測定の記録はまだありません</p>;

  const recorded = new Set(records.map((r) => r.item_id));
  const chartItems = items.filter((i) => recorded.has(i.id) && (i.is_active || String(i.id) === itemParam));
  const selected = chartItems.find((i) => String(i.id) === itemParam) ?? chartItems[0];

  // 項目ごとの最新値と自己ベスト
  const summary = activeItems
    .filter((i) => recorded.has(i.id))
    .map((i) => {
      const rs = records.filter((r) => r.item_id === i.id);
      const best = i.higher_is_better ? Math.max(...rs.map((r) => r.value)) : Math.min(...rs.map((r) => r.value));
      return { item: i, latest: rs[0], best, rank: ranks.get(i.id) };
    });

  return (
    <div>
      <h2>項目ごとの最新値・自己ベスト</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>項目</th>
              <th className="num">最新</th>
              <th>測定日</th>
              <th className="num">自己ベスト</th>
              <th className="num">チーム内順位</th>
            </tr>
          </thead>
          <tbody>
            {summary.map((s) => (
              <tr key={s.item.id}>
                <td className="wrap">{s.item.name}</td>
                <td className="num">{withUnit(s.latest.value, s.item.unit)}</td>
                <td>{fullDate(s.latest.measured_on)}</td>
                <td className="num">{withUnit(s.best, s.item.unit)}</td>
                <td className="num">{s.rank ? `${s.rank.rank}位 / ${s.rank.total}人` : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected ? (
        <>
          <h2>推移グラフ</h2>
          <div className="choices" style={{ marginBottom: 12 }}>
            {chartItems.map((i) => (
              <Link
                key={i.id}
                href={withQuery(basePath, { tab: "physical", item: i.id })}
                className={`btn small ${i.id === selected.id ? "" : "secondary"}`}
              >
                {i.name}
              </Link>
            ))}
          </div>
          <div className="card">
            <strong>
              {selected.name}（{selected.unit}）
            </strong>
            <LineChart
              unit={selected.unit}
              points={records.filter((r) => r.item_id === selected.id).map((r) => ({ date: r.measured_on, value: r.value }))}
            />
          </div>
        </>
      ) : null}

      <h2>すべての記録</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>測定日</th>
              <th>項目</th>
              <th className="num">値</th>
              {mode === "staff" ? <th>操作</th> : null}
            </tr>
          </thead>
          <tbody>
            {records.map((r) => {
              const item = itemMap.get(r.item_id);
              return (
                <tr key={r.id}>
                  <td>{fullDate(r.measured_on)}</td>
                  <td className="wrap">
                    {item?.name ?? "-"}
                    {item && !item.is_active ? <span className="muted">（無効）</span> : null}
                  </td>
                  {mode === "staff" ? (
                    <>
                      <td className="num">
                        <form id={`pf${r.id}`} action={updatePhysical} className="with-unit">
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="returnTo" value={returnTo} />
                          <input
                            className="compact"
                            name="value"
                            inputMode="decimal"
                            defaultValue={fmt(r.value)}
                            style={{ width: 100 }}
                            aria-label="測定値"
                          />
                          <span>{item?.unit}</span>
                        </form>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button type="submit" form={`pf${r.id}`} className="btn small">修正</button>
                          <DeleteStaff kind="physical" id={r.id} returnTo={returnTo} />
                        </div>
                      </td>
                    </>
                  ) : (
                    <td className="num">{withUnit(r.value, item?.unit ?? "")}</td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

async function PitchingTab({ userId, mode, returnTo }: { userId: number; mode: "player" | "staff"; returnTo: string }) {
  const rows = await pitchingRecords(userId);
  if (rows.length === 0) return <p className="muted">ラプソード（投手）の記録はまだありません</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>測定日</th>
            {PITCHING_FIELDS.map((f) => (
              <th key={f.key} className="num">
                {f.label}（{f.unit}）
              </th>
            ))}
            {mode === "staff" ? <th>操作</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{fullDate(r.measured_on)}</td>
              {PITCHING_FIELDS.map((f) =>
                mode === "staff" ? (
                  <td key={f.key} className="num">
                    <input
                      form={`pt${r.id}`}
                      className="compact"
                      name={f.key}
                      inputMode="decimal"
                      defaultValue={r[f.key] === null ? "" : fmt(r[f.key])}
                      style={{ width: 80 }}
                      aria-label={f.label}
                    />
                  </td>
                ) : (
                  <td key={f.key} className="num">{fmt(r[f.key])}</td>
                ),
              )}
              {mode === "staff" ? (
                <td>
                  <div style={{ display: "flex", gap: 6 }}>
                    <form id={`pt${r.id}`} action={updatePitching}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="returnTo" value={returnTo} />
                      <button type="submit" className="btn small">修正</button>
                    </form>
                    <DeleteStaff kind="pitching" id={r.id} returnTo={returnTo} />
                  </div>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function BattingTab({ userId, mode, returnTo }: { userId: number; mode: "player" | "staff"; returnTo: string }) {
  const rows = await battingRecords(userId);
  if (rows.length === 0) return <p className="muted">ラプソード（打者）の記録はまだありません</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>測定日</th>
            {BATTING_FIELDS.map((f) => (
              <th key={f.key} className="num">
                {f.label}（{f.unit}）
              </th>
            ))}
            {mode === "staff" ? <th>操作</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{fullDate(r.measured_on)}</td>
              {BATTING_FIELDS.map((f) =>
                mode === "staff" ? (
                  <td key={f.key} className="num">
                    <input
                      form={`bt${r.id}`}
                      className="compact"
                      name={f.key}
                      inputMode="decimal"
                      defaultValue={r[f.key] === null ? "" : fmt(r[f.key])}
                      style={{ width: 80 }}
                      aria-label={f.label}
                    />
                  </td>
                ) : (
                  <td key={f.key} className="num">{fmt(r[f.key])}</td>
                ),
              )}
              {mode === "staff" ? (
                <td>
                  <div style={{ display: "flex", gap: 6 }}>
                    <form id={`bt${r.id}`} action={updateBatting}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="returnTo" value={returnTo} />
                      <button type="submit" className="btn small">修正</button>
                    </form>
                    <DeleteStaff kind="batting" id={r.id} returnTo={returnTo} />
                  </div>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function ConditionTab({ userId, mode }: { userId: number; mode: "player" | "staff" }) {
  const rows = await conditionRecords(userId);
  if (rows.length === 0) return <p className="muted">体調の記録はまだありません</p>;
  return (
    <>
      <div className="card">
        <strong>疲労度の推移（1＝元気 〜 5＝とても疲れている）</strong>
        <LineChart unit="" points={rows.map((r) => ({ date: r.recorded_on, value: r.fatigue }))} />
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>日付</th>
              <th>疲労度</th>
              <th className="num">睡眠時間</th>
              <th>痛みのある部位</th>
              {mode === "player" ? <th>操作</th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const alert = r.fatigue >= 4 || r.pain_parts.length > 0;
              return (
                <tr key={r.id} className={alert ? "alert" : undefined}>
                  <td>{fullDate(r.recorded_on)}</td>
                  <td>{FATIGUE_LABEL[r.fatigue]}</td>
                  <td className="num">{fmt(r.sleep_hours)} 時間</td>
                  <td className="wrap">
                    {r.pain_parts.length ? r.pain_parts.join("、") : "なし"}
                    {r.pain_note ? `（${r.pain_note}）` : ""}
                  </td>
                  {mode === "player" ? (
                    <td>
                      <DeleteOwn kind="condition" id={r.id} />
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

async function MealTab({ userId, mode }: { userId: number; mode: "player" | "staff" }) {
  const rows = await mealRecords(userId);
  if (rows.length === 0) return <p className="muted">食事の記録はまだありません</p>;
  return (
    <>
      <div className="card">
        <strong>総摂取カロリーの推移（kcal）</strong>
        <LineChart unit="kcal" points={rows.map((r) => ({ date: r.recorded_on, value: r.calories }))} />
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>日付</th>
              <th className="num">カロリー</th>
              <th className="num">P</th>
              <th className="num">F</th>
              <th className="num">C</th>
              <th>PFC比率</th>
              {mode === "player" ? <th>操作</th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const ratio = pfcRatio(r.protein_g, r.fat_g, r.carbs_g);
              return (
                <tr key={r.id}>
                  <td>{fullDate(r.recorded_on)}</td>
                  <td className="num">{fmt(r.calories)} kcal</td>
                  <td className="num">{fmt(r.protein_g)} g</td>
                  <td className="num">{fmt(r.fat_g)} g</td>
                  <td className="num">{fmt(r.carbs_g)} g</td>
                  <td>{ratio ? `P${ratio.p}% / F${ratio.f}% / C${ratio.c}%` : "-"}</td>
                  {mode === "player" ? (
                    <td>
                      <DeleteOwn kind="meal" id={r.id} />
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

async function MobilityTab({ userId, mode }: { userId: number; mode: "player" | "staff" }) {
  const rows = await mobilityRecords(userId);
  if (rows.length === 0) return <p className="muted">可動域チェックの記録はまだありません</p>;
  const mark = (b: boolean) => (b ? "〇" : "×");
  return (
    <>
      <h2>最新と前回の比較</h2>
      <MobilityCompare latest={rows[0]} previous={rows[1]} />
      <h2>これまでの記録</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>日付</th>
              {MOBILITY_BOOL_ITEMS.map((i) => (
                <th key={i.key}>
                  {i.part}
                  <br />
                  <span className="hint">{i.label}</span>
                </th>
              ))}
              <th>開脚</th>
              {mode === "player" ? <th>操作</th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{fullDate(r.checked_on)}</td>
                {MOBILITY_BOOL_ITEMS.map((i) => (
                  <td key={i.key}>{mark(r[i.key])}</td>
                ))}
                <td>{r.hip_split_level}</td>
                {mode === "player" ? (
                  <td>
                    <DeleteOwn kind="mobility" id={r.id} />
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
