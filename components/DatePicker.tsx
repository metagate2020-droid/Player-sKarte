import { fullDate } from "@/lib/date";

/** 入力する日付を切り替える（その日の入力済みデータを読み込む） */
export function DatePicker({
  path,
  date,
  today,
  hidden = {},
}: {
  path: string;
  date: string;
  today: string;
  hidden?: Record<string, string>; // 日付を変えても引き継ぐ値
}) {
  return (
    <form method="get" action={path} className="toolbar">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <div className="field">
        <label htmlFor="pick-date">日付</label>
        <input id="pick-date" type="date" name="date" defaultValue={date} max={today} required />
      </div>
      <button type="submit" className="btn secondary">
        この日を表示
      </button>
      {date !== today ? <span className="muted">※ {fullDate(date)} の記録を編集中</span> : null}
    </form>
  );
}
