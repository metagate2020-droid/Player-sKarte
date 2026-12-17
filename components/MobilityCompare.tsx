import { MOBILITY_BOOL_ITEMS, SPLIT_LEVELS } from "@/lib/constants";
import type { MobilityRow } from "@/lib/data";
import { shortDate } from "@/lib/date";

type Cmp = "up" | "same" | "down";
const CMP_LABEL: Record<Cmp, string> = { up: "改善", same: "維持", down: "悪化" };

function compare(now: number, prev: number): Cmp {
  return now > prev ? "up" : now < prev ? "down" : "same";
}

const mark = (b: boolean) => (b ? "〇" : "×");

/** 最新と前回の可動域チェックを並べて比較する */
export function MobilityCompare({ latest, previous }: { latest: MobilityRow; previous?: MobilityRow }) {
  return (
    <div className="table-wrap">
      <table className="cmp-table">
        <thead>
          <tr>
            <th>項目</th>
            <th>
              前回
              {previous ? <div className="hint">{shortDate(previous.checked_on)}</div> : null}
            </th>
            <th>
              今回
              <div className="hint">{shortDate(latest.checked_on)}</div>
            </th>
            <th>比較</th>
          </tr>
        </thead>
        <tbody>
          {MOBILITY_BOOL_ITEMS.map((item) => {
            const now = latest[item.key];
            const prev = previous?.[item.key];
            const c = prev === undefined ? null : compare(Number(now), Number(prev));
            return (
              <tr key={item.key}>
                <td className="wrap">
                  {item.part}：{item.label}
                </td>
                <td>{prev === undefined ? "-" : mark(prev)}</td>
                <td>{mark(now)}</td>
                <td>{c ? <span className={`cmp ${c}`}>{CMP_LABEL[c]}</span> : "-"}</td>
              </tr>
            );
          })}
          <tr>
            <td className="wrap">股関節：開脚</td>
            <td>{previous ? previous.hip_split_level : "-"}</td>
            <td>{latest.hip_split_level}</td>
            <td>
              {previous ? (
                <span className={`cmp ${compare(latest.hip_split_level, previous.hip_split_level)}`}>
                  {CMP_LABEL[compare(latest.hip_split_level, previous.hip_split_level)]}
                </span>
              ) : (
                "-"
              )}
            </td>
          </tr>
        </tbody>
      </table>
      <p className="hint" style={{ padding: "0 10px" }}>
        開脚の段階：{Object.values(SPLIT_LEVELS).join(" ／ ")}
        {!previous ? "。前回の記録がないため、比較は次回から表示されます" : ""}
      </p>
    </div>
  );
}
