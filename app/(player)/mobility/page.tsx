import { requirePlayer } from "@/lib/auth";
import { mobilityRecords } from "@/lib/data";
import { addDays, fullDate, todayJst } from "@/lib/date";
import { MOBILITY_BOOL_ITEMS, MOBILITY_INTERVAL_DAYS, SPLIT_HOWTO, SPLIT_LEVELS } from "@/lib/constants";
import { saveMobility } from "@/actions/player";
import { Flash } from "@/components/Flash";
import { MobilityCompare } from "@/components/MobilityCompare";

export default async function MobilityPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const user = await requirePlayer();
  const sp = await searchParams;
  const today = todayJst();
  const rows = await mobilityRecords(user.id, 2);
  const last = rows[0];
  const next = last ? addDays(last.checked_on, MOBILITY_INTERVAL_DAYS) : null;

  return (
    <>
      <h1>可動域セルフチェック</h1>
      <p className="muted">
        2週間に1回チェックしましょう。前回：{last ? fullDate(last.checked_on) : "未実施"} ／ 次回の目安：
        {next ? fullDate(next) : "今すぐ"}
      </p>
      <Flash msg={sp.msg} error={sp.error} />

      {last ? (
        <>
          <h2>前回との比較</h2>
          <MobilityCompare latest={rows[0]} previous={rows[1]} />
        </>
      ) : null}

      <h2>チェックを入力する</h2>
      <form action={saveMobility} className="card">
        <div className="field">
          <label htmlFor="date">チェック日</label>
          <input id="date" type="date" name="date" defaultValue={today} max={today} required />
          <p className="hint">同じ日に2回保存すると上書きされます。</p>
        </div>

        {MOBILITY_BOOL_ITEMS.map((item) => (
          <div key={item.key} className="mob-item">
            <label>
              {item.part}：{item.label}
            </label>
            <p className="howto">{item.howto}</p>
            <div className="choices">
              <label className="choice">
                <input type="radio" name={item.key} value="1" required />
                <span>〇</span>
              </label>
              <label className="choice">
                <input type="radio" name={item.key} value="0" required />
                <span>×</span>
              </label>
            </div>
          </div>
        ))}

        <div className="mob-item">
          <label>股関節：開脚</label>
          <p className="howto">{SPLIT_HOWTO}</p>
          <div className="choices">
            {[0, 1, 2, 3].map((n) => (
              <label key={n} className="choice">
                <input type="radio" name="hip_split_level" value={n} required />
                <span>{SPLIT_LEVELS[n]}</span>
              </label>
            ))}
          </div>
        </div>

        <button type="submit" className="btn block" style={{ marginTop: 12 }}>
          保存する
        </button>
      </form>
    </>
  );
}
