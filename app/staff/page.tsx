import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { dashboard } from "@/lib/data";
import { fullDate, todayJst } from "@/lib/date";
import { fmt } from "@/lib/format";

export default async function StaffHome({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireStaff();
  const { q = "" } = await searchParams;
  const today = todayJst();
  const rows = await dashboard(today, q.trim());
  const alertCount = rows.filter((r) => (r.fatigue ?? 0) >= 4 || (r.pain_parts?.length ?? 0) > 0).length;
  const conditionDone = rows.filter((r) => r.today_condition).length;
  const mealDone = rows.filter((r) => r.today_meal).length;

  return (
    <>
      <h1>利用者一覧</h1>
      <div className="grid" style={{ marginBottom: 16 }}>
        <div className="stat">
          <div className="label">今日（{fullDate(today)}）の体調入力</div>
          <div className="value">
            {conditionDone} / {rows.length}人
          </div>
        </div>
        <div className="stat">
          <div className="label">今日の食事入力</div>
          <div className="value">
            {mealDone} / {rows.length}人
          </div>
        </div>
        <div className="stat">
          <div className="label">注意（疲労度4以上・痛みあり）</div>
          <div className="value" style={{ color: alertCount ? "var(--alert)" : undefined }}>
            {alertCount}人
          </div>
        </div>
      </div>

      <form method="get" className="toolbar">
        <div className="field">
          <label htmlFor="q">名前で絞り込み</label>
          <input id="q" name="q" type="text" defaultValue={q} placeholder="例：タロウ" />
        </div>
        <button type="submit" className="btn">
          絞り込む
        </button>
        {q ? (
          <Link href="/staff" className="btn secondary">
            解除
          </Link>
        ) : null}
      </form>

      {rows.length === 0 ? (
        <p className="muted">該当する利用者がいません</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>名前</th>
                <th>今日の体調</th>
                <th className="num">最新の疲労度</th>
                <th className="num">最新の睡眠</th>
                <th>痛みのある部位</th>
                <th>今日の食事</th>
                <th>可動域 前回</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const alert = (r.fatigue ?? 0) >= 4 || (r.pain_parts?.length ?? 0) > 0;
                return (
                  <tr key={r.id} className={alert ? "alert" : undefined}>
                    <td>
                      <Link href={`/staff/players/${r.id}`}>{r.name}</Link>
                    </td>
                    <td>{r.today_condition ? <span className="badge ok">入力済み</span> : <span className="badge ng">未入力</span>}</td>
                    <td className="num">
                      {r.fatigue ?? "-"}
                      {r.last_condition_on && r.last_condition_on !== today ? (
                        <div className="hint">{fullDate(r.last_condition_on)}</div>
                      ) : null}
                    </td>
                    <td className="num">{r.sleep_hours !== null ? `${fmt(r.sleep_hours)} 時間` : "-"}</td>
                    <td className="wrap">
                      {r.pain_parts === null ? "-" : r.pain_parts.length ? r.pain_parts.join("、") : "なし"}
                      {r.pain_note ? `（${r.pain_note}）` : ""}
                    </td>
                    <td>{r.today_meal ? <span className="badge ok">入力済み</span> : <span className="badge ng">未入力</span>}</td>
                    <td>{fullDate(r.last_mobility_on)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
