import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { battingRecords, listActivePlayers, pitchingRecords } from "@/lib/data";
import { fullDate, isValidDate, todayJst } from "@/lib/date";
import { BATTING_FIELDS, PITCHING_FIELDS } from "@/lib/constants";
import { fmt } from "@/lib/format";
import { withQuery } from "@/lib/form";
import { saveRapsodo } from "@/actions/staff";
import { Flash } from "@/components/Flash";

export default async function RapsodoInputPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; player?: string; type?: string; msg?: string; error?: string }>;
}) {
  await requireStaff();
  const sp = await searchParams;
  const today = todayJst();
  const date = isValidDate(sp.date) ? sp.date : today;
  const type = sp.type === "bat" ? "bat" : "pitch";
  const players = await listActivePlayers();
  const player = players.find((p) => String(p.id) === sp.player);
  const fields = type === "pitch" ? PITCHING_FIELDS : BATTING_FIELDS;

  // 選んだ選手のこの日の登録済みデータ
  const todays = player
    ? type === "pitch"
      ? (await pitchingRecords(player.id)).filter((r) => r.measured_on === date)
      : (await battingRecords(player.id)).filter((r) => r.measured_on === date)
    : [];

  const base = { date, player: player?.id };
  return (
    <>
      <h1>ラプソード入力</h1>
      <Flash msg={sp.msg} error={sp.error} />
      <nav className="tabs">
        <Link href={withQuery("/staff/rapsodo", { ...base, type: "pitch" })} className={type === "pitch" ? "active" : undefined}>
          投手
        </Link>
        <Link href={withQuery("/staff/rapsodo", { ...base, type: "bat" })} className={type === "bat" ? "active" : undefined}>
          打者
        </Link>
      </nav>

      {players.length === 0 ? (
        <p className="muted">選手が登録されていません。「メンバー管理」で追加してください。</p>
      ) : (
        <form action={saveRapsodo} className="card" key={`${type}-${date}-${player?.id}-${sp.msg}`}>
          <input type="hidden" name="type" value={type} />
          <div className="grid">
            <div className="field">
              <label htmlFor="date">測定日</label>
              <input id="date" type="date" name="date" defaultValue={date} required />
            </div>
            <div className="field">
              <label htmlFor="player">選手</label>
              <select id="player" name="player" defaultValue={player?.id ?? ""} required>
                <option value="" disabled>
                  選手を選んでください
                </option>
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid">
            {fields.map((f) => (
              <div className="field" key={f.key}>
                <label htmlFor={f.key}>
                  {f.label} {f.required ? null : <span className="hint">（任意）</span>}
                </label>
                <div className="with-unit">
                  <input id={f.key} name={f.key} inputMode="decimal" required={f.required} />
                  <span>{f.unit}</span>
                </div>
              </div>
            ))}
          </div>
          <button type="submit" className="btn">
            保存する（続けて入力できます）
          </button>
        </form>
      )}

      {player ? (
        <>
          <h2>
            {player.name}さん・{fullDate(date)} の登録済みデータ（{todays.length}件）
          </h2>
          {todays.length === 0 ? (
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
                  {todays.map((r) => (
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
            修正・削除は <Link href={`/staff/players/${player.id}?tab=${type === "pitch" ? "pitching" : "batting"}`}>選手カルテ</Link>{" "}
            から行えます。
          </p>
        </>
      ) : null}
    </>
  );
}
