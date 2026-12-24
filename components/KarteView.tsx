import Link from "next/link";
import {
  battingRecords,
  conditionRecords,
  listItems,
  mealRecords,
  mobilityRecords,
  physicalRecords,
  pitchingRecords,
} from "@/lib/data";
import { BATTING_FIELDS, FATIGUE_LABEL, MOBILITY_BOOL_ITEMS, PITCHING_FIELDS } from "@/lib/constants";
import { fullDate } from "@/lib/date";
import { fmt, pfcRatio, withUnit } from "@/lib/format";
import { withQuery } from "@/lib/form";
import { summarizeBest } from "@/lib/best";
import { LineChart } from "./LineChart";
import { KarteTabs } from "./KarteTabs";
import { MobilityCompare } from "./MobilityCompare";
import { ConfirmButton } from "./ConfirmButton";
import { deleteOwnRecord, updateOwnRecord } from "@/actions/player";

export const KARTE_TABS = [
  { key: "physical", label: "フィジカル" },
  { key: "pitching", label: "ラプソード投手" },
  { key: "batting", label: "ラプソード打者" },
  { key: "condition", label: "体調" },
  { key: "meal", label: "食事" },
  { key: "mobility", label: "可動域" },
] as const;

/** player＝本人（修正・削除できる）、staff＝トレーナー（閲覧のみ） */
type Mode = "player" | "staff";

type Props = {
  userId: number;
  tab: string;
  itemParam?: string;
  basePath: string; // "/records" または "/staff/players/12"
  mode: Mode;
};

/** 1人分のカルテ（S14・S21で共通利用） */
export async function KarteView({ userId, tab, itemParam, basePath, mode }: Props) {
  const current = KARTE_TABS.some((t) => t.key === tab) ? tab : "physical";
  const link = (key: string) => withQuery(basePath, { tab: key });

  return (
    <div>
      <KarteTabs current={current} tabs={KARTE_TABS.map((t) => ({ ...t, href: link(t.key) }))} />
      {current === "physical" && <PhysicalTab {...{ userId, itemParam, basePath, mode }} />}
      {current === "pitching" && <PitchingTab {...{ userId, mode }} />}
      {current === "batting" && <BattingTab {...{ userId, mode }} />}
      {current === "condition" && <ConditionTab {...{ userId, mode }} />}
      {current === "meal" && <MealTab {...{ userId, mode }} />}
      {current === "mobility" && <MobilityTab {...{ userId, mode }} />}
    </div>
  );
}

function DeleteOwn({ kind, id, item }: { kind: string; id: number; item?: string }) {
  return (
    <form action={deleteOwnRecord}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="item" value={item ?? ""} />
      <ConfirmButton message="この記録を削除しますか？ 削除すると元に戻せません。" className="btn danger small">
        削除
      </ConfirmButton>
    </form>
  );
}

async function PhysicalTab({
  userId,
  itemParam,
  basePath,
  mode,
}: {
  userId: number;
  itemParam?: string;
  basePath: string;
  mode: Mode;
}) {
  const [items, records] = await Promise.all([listItems(false), physicalRecords(userId)]);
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
      const best = i.is_ranked
        ? summarizeBest(rs.map((r) => ({ date: r.measured_on, value: r.value })), i.higher_is_better)
        : null;
      return { item: i, latest: rs[0], best: best?.best.value };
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
            </tr>
          </thead>
          <tbody>
            {summary.map((s) => (
              <tr key={s.item.id}>
                <td className="wrap">{s.item.name}</td>
                <td className="num">{withUnit(s.latest.value, s.item.unit)}</td>
                <td>{fullDate(s.latest.measured_on)}</td>
                <td className="num">{withUnit(s.best, s.item.unit)}</td>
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
              {mode === "player" ? <th>操作</th> : null}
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
                  {mode === "player" ? (
                    <>
                      <td className="num">
                        <form id={`pf${r.id}`} action={updateOwnRecord} className="with-unit">
                          <input type="hidden" name="kind" value="physical" />
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="item" value={itemParam ?? ""} />
                          <input
                            className="compact"
                            name="value"
                            inputMode="decimal"
                            defaultValue={r.value}
                            style={{ width: 84 }}
                            aria-label="測定値"
                          />
                          <span>{item?.unit}</span>
                        </form>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button type="submit" form={`pf${r.id}`} className="btn small">修正</button>
                          <DeleteOwn kind="physical" id={r.id} item={itemParam} />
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

async function PitchingTab({ userId, mode }: { userId: number; mode: Mode }) {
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
            {mode === "player" ? <th>操作</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{fullDate(r.measured_on)}</td>
              {PITCHING_FIELDS.map((f) =>
                mode === "player" ? (
                  <td key={f.key} className="num">
                    <input
                      form={`pt${r.id}`}
                      className="compact"
                      name={f.key}
                      inputMode="decimal"
                      defaultValue={r[f.key] ?? ""}
                      style={{ width: 80 }}
                      aria-label={f.label}
                    />
                  </td>
                ) : (
                  <td key={f.key} className="num">{fmt(r[f.key])}</td>
                ),
              )}
              {mode === "player" ? (
                <td>
                  <div className="row-actions">
                    <form id={`pt${r.id}`} action={updateOwnRecord}>
                      <input type="hidden" name="kind" value="pitching" />
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="btn small">修正</button>
                    </form>
                    <DeleteOwn kind="pitching" id={r.id} />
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

async function BattingTab({ userId, mode }: { userId: number; mode: Mode }) {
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
            {mode === "player" ? <th>操作</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{fullDate(r.measured_on)}</td>
              {BATTING_FIELDS.map((f) =>
                mode === "player" ? (
                  <td key={f.key} className="num">
                    <input
                      form={`bt${r.id}`}
                      className="compact"
                      name={f.key}
                      inputMode="decimal"
                      defaultValue={r[f.key] ?? ""}
                      style={{ width: 80 }}
                      aria-label={f.label}
                    />
                  </td>
                ) : (
                  <td key={f.key} className="num">{fmt(r[f.key])}</td>
                ),
              )}
              {mode === "player" ? (
                <td>
                  <div className="row-actions">
                    <form id={`bt${r.id}`} action={updateOwnRecord}>
                      <input type="hidden" name="kind" value="batting" />
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="btn small">修正</button>
                    </form>
                    <DeleteOwn kind="batting" id={r.id} />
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

async function ConditionTab({ userId, mode }: { userId: number; mode: Mode }) {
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

async function MealTab({ userId, mode }: { userId: number; mode: Mode }) {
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

async function MobilityTab({ userId, mode }: { userId: number; mode: Mode }) {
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
