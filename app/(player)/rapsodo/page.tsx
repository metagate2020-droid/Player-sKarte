import Link from "next/link";
import { requirePlayer } from "@/lib/auth";
import { battingRecords, pitchingRecords } from "@/lib/data";
import { fullDate, isValidDate, todayJst } from "@/lib/date";
import { BATTING_FIELDS, PITCHING_FIELDS } from "@/lib/constants";
import { fmt } from "@/lib/format";
import { withQuery } from "@/lib/form";
import { saveRapsodo } from "@/actions/player";
import { Flash } from "@/components/Flash";
import { DatePicker } from "@/components/DatePicker";

export default async function RapsodoPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; type?: string; msg?: string; error?: string }>;
}) {
  const user = await requirePlayer();
  const sp = await searchParams;
  const today = todayJst();
  const date = isValidDate(sp.date) ? sp.date : today;
  const type = sp.type === "bat" ? "bat" : "pitch";
  const fields = type === "pitch" ? PITCHING_FIELDS : BATTING_FIELDS;
  const rows = (type === "pitch" ? await pitchingRecords(user.id) : await battingRecords(user.id)).filter(
    (r) => r.measured_on === date,
  );
  const tab = (t: string, label: string) => (
    <Link href={withQuery("/rapsodo", { date, type: t })} className={type === t ? "active" : undefined}>
      {label}
    </Link>
  );

  return (
    <>
      <h1>ラプソード入力</h1>
      <p className="muted">ラプソードで測定した人だけが使う画面です。使っていない人は入力しなくて大丈夫です。</p>
      <Flash msg={sp.msg} error={sp.error} />
      <nav className="tabs">
        {tab("pitch", "投手")}
        {tab("bat", "打者")}
      </nav>
      <DatePicker path="/rapsodo" date={date} today={today} hidden={{ type }} />

      {/* 1件保存するたびに入力欄を空に戻す */}
      <form action={saveRapsodo} className="card" key={`${type}-${date}-${rows.length}`}>
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="date" value={date} />
        {fields.map((f) => (
          <div className="field" key={f.key}>
            <label htmlFor={f.key}>
              {f.label} {f.required ? null : <span className="hint">（任意）</span>}
            </label>
            <div className="with-unit">
              <input id={f.key} name={f.key} type="number" inputMode="decimal" step="any" required={f.required} />
              <span>{f.unit}</span>
            </div>
          </div>
        ))}
        <button type="submit" className="btn block">
          保存する（続けて入力できます）
        </button>
      </form>

      <h2>
        {fullDate(date)} の登録済みデータ（{rows.length}件）
      </h2>
      {rows.length === 0 ? (
        <p className="muted">まだありません</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {fields.map((f) => (
                  <th key={f.key} className="num">
                    {f.label}（{f.unit}）
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  {fields.map((f) => (
                    <td key={f.key} className="num">
                      {fmt((r as unknown as Record<string, number | null>)[f.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted">
        修正・削除は <Link href={`/records?tab=${type === "pitch" ? "pitching" : "batting"}`}>自分の記録</Link> から行えます。
      </p>
    </>
  );
}
