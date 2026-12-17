import { requireStaff } from "@/lib/auth";
import { listActivePlayers, listItems } from "@/lib/data";
import { q } from "@/lib/db";
import { fullDate, isValidDate, todayJst } from "@/lib/date";
import { fmt } from "@/lib/format";
import { savePhysicalBulk } from "@/actions/staff";
import { Flash } from "@/components/Flash";

export default async function PhysicalInputPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; item?: string; msg?: string; error?: string; count?: string }>;
}) {
  await requireStaff();
  const sp = await searchParams;
  const today = todayJst();
  const date = isValidDate(sp.date) ? sp.date : today;
  const [items, players] = await Promise.all([listItems(), listActivePlayers()]);
  const item = items.find((i) => String(i.id) === sp.item) ?? items[0];
  const existing = item
    ? await q<{ user_id: number; value: number }>(
        "SELECT user_id, value::float8 AS value FROM physical_records WHERE item_id = $1 AND measured_on = $2",
        [item.id, date],
      )
    : [];
  const valueOf = new Map(existing.map((e) => [e.user_id, e.value]));

  return (
    <>
      <h1>フィジカル測定入力（まとめて入力）</h1>
      <Flash msg={sp.msg} error={sp.error} />
      {sp.msg === "saved" && sp.count ? <p className="muted">{sp.count}人分を保存しました。</p> : null}

      <form method="get" className="toolbar">
        <div className="field">
          <label htmlFor="date">測定日</label>
          <input id="date" type="date" name="date" defaultValue={date} required />
        </div>
        <div className="field">
          <label htmlFor="item">測定項目</label>
          <select id="item" name="item" defaultValue={item?.id}>
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}（{i.unit}）
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn secondary">
          表示を切り替える
        </button>
      </form>

      {!item ? (
        <p className="muted">有効な測定項目がありません。「測定項目管理」で追加してください。</p>
      ) : players.length === 0 ? (
        <p className="muted">選手が登録されていません。「メンバー管理」で追加してください。</p>
      ) : (
        <form action={savePhysicalBulk} key={`${date}-${item.id}`}>
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="item" value={item.id} />
          <h2>
            {fullDate(date)}：{item.name}（{item.unit}・{item.higher_is_better ? "大きいほど良い" : "小さいほど良い"}）
          </h2>
          <p className="muted">空欄の選手は保存されません。すでに入力済みの値は上書きされます。</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>選手名</th>
                  <th>値</th>
                </tr>
              </thead>
              <tbody>
                {players.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>
                      <div className="with-unit">
                        <input
                          className="compact"
                          name={`v_${p.id}`}
                          inputMode="decimal"
                          defaultValue={valueOf.has(p.id) ? fmt(valueOf.get(p.id)) : ""}
                          style={{ maxWidth: 140 }}
                          aria-label={`${p.name}の値`}
                        />
                        <span>{item.unit}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ marginTop: 16 }}>
            <button type="submit" className="btn">
              まとめて保存する
            </button>
          </p>
        </form>
      )}
    </>
  );
}
