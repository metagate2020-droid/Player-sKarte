import { requirePlayer } from "@/lib/auth";
import { conditionOn } from "@/lib/data";
import { isValidDate, todayJst } from "@/lib/date";
import { FATIGUE_LABEL, PAIN_PARTS } from "@/lib/constants";
import { fmt } from "@/lib/format";
import { saveCondition } from "@/actions/player";
import { Flash } from "@/components/Flash";
import { DatePicker } from "@/components/DatePicker";

export default async function ConditionPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; msg?: string; error?: string }>;
}) {
  const user = await requirePlayer();
  const sp = await searchParams;
  const today = todayJst();
  const date = isValidDate(sp.date) ? sp.date : today;
  const current = await conditionOn(user.id, date);

  return (
    <>
      <h1>体調入力</h1>
      <Flash msg={sp.msg} error={sp.error} />
      <DatePicker path="/condition" date={date} today={today} />
      {current ? <p className="muted">この日はすでに入力済みです。保存すると上書きされます。</p> : null}

      <form action={saveCondition} className="card" key={date}>
        <input type="hidden" name="date" value={date} />
        <div className="field">
          <label>
            疲労度 <span className="hint">（1＝元気 〜 5＝とても疲れている）</span>
          </label>
          <div className="choices">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="choice" title={FATIGUE_LABEL[n]}>
                <input type="radio" name="fatigue" value={n} defaultChecked={current?.fatigue === n} required />
                <span>{n}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="field">
          <label htmlFor="sleep_hours">睡眠時間</label>
          <div className="with-unit">
            <input
              id="sleep_hours"
              name="sleep_hours"
              type="number"
              inputMode="decimal"
              step="0.5"
              min="0"
              max="24"
              required
              defaultValue={current ? fmt(current.sleep_hours) : ""}
            />
            <span>時間</span>
          </div>
        </div>

        <div className="field">
          <label>
            痛みのある部位 <span className="hint">（なければ何も選ばない）</span>
          </label>
          <div className="choices">
            {PAIN_PARTS.map((p) => (
              <label key={p} className="choice">
                <input type="checkbox" name="pain_parts" value={p} defaultChecked={current?.pain_parts.includes(p)} />
                <span>{p}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="field">
          <label htmlFor="pain_note">
            その他の部位・メモ <span className="hint">（任意）</span>
          </label>
          <input id="pain_note" name="pain_note" type="text" maxLength={200} defaultValue={current?.pain_note ?? ""} />
        </div>

        <button type="submit" className="btn block">
          保存する
        </button>
      </form>
    </>
  );
}
