import { requireStaff } from "@/lib/auth";
import { listItems } from "@/lib/data";
import { addItem, setItemActive, updateItem } from "@/actions/staff";
import { Flash } from "@/components/Flash";

export default async function ItemsPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const items = await listItems(false);
  const nextOrder = items.reduce((m, i) => Math.max(m, i.sort_order), 0) + 1;

  return (
    <>
      <h1>測定項目管理（フィジカル）</h1>
      <Flash msg={sp.msg} error={sp.error} />
      <p className="muted">
        ここで設定した項目は、全利用者に共通で使われます。項目は削除せず「無効化」します。無効化した項目は入力画面と自己ベスト画面に表示されなくなりますが、過去の記録は残ります。
      </p>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>表示順</th>
              <th>項目名</th>
              <th>単位</th>
              <th>良い方向</th>
              <th>自己ベスト</th>
              <th>状態</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} style={i.is_active ? undefined : { opacity: 0.6 }}>
                <td>
                  <input form={`it${i.id}`} className="compact" name="sort_order" inputMode="numeric" defaultValue={i.sort_order} style={{ width: 60 }} aria-label="表示順" />
                </td>
                <td>
                  <input form={`it${i.id}`} type="text" className="compact" name="name" defaultValue={i.name} style={{ minWidth: 220 }} aria-label="項目名" required />
                </td>
                <td>
                  <input form={`it${i.id}`} type="text" className="compact" name="unit" defaultValue={i.unit} style={{ width: 70 }} aria-label="単位" required />
                </td>
                <td>
                  <select form={`it${i.id}`} className="compact" name="higher_is_better" defaultValue={i.higher_is_better ? "1" : "0"} aria-label="良い方向">
                    <option value="1">大きいほど良い</option>
                    <option value="0">小さいほど良い</option>
                  </select>
                </td>
                <td>
                  <select form={`it${i.id}`} className="compact" name="is_ranked" defaultValue={i.is_ranked ? "1" : "0"} aria-label="自己ベスト対象">
                    <option value="1">対象</option>
                    <option value="0">対象外</option>
                  </select>
                </td>
                <td>{i.is_active ? <span className="badge ok">有効</span> : <span className="badge ng">無効</span>}</td>
                <td>
                  <div style={{ display: "flex", gap: 6 }}>
                    <form id={`it${i.id}`} action={updateItem}>
                      <input type="hidden" name="id" value={i.id} />
                      <button type="submit" className="btn small">保存</button>
                    </form>
                    <form action={setItemActive}>
                      <input type="hidden" name="id" value={i.id} />
                      <input type="hidden" name="active" value={i.is_active ? "0" : "1"} />
                      <button type="submit" className={`btn small ${i.is_active ? "danger" : "secondary"}`}>
                        {i.is_active ? "無効化" : "有効に戻す"}
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>項目を追加する</h2>
      <form action={addItem} className="card">
        <div className="grid">
          <div className="field">
            <label htmlFor="name">項目名</label>
            <input id="name" name="name" type="text" required placeholder="例：握力" />
          </div>
          <div className="field">
            <label htmlFor="unit">単位</label>
            <input id="unit" name="unit" type="text" required placeholder="例：kg" />
          </div>
          <div className="field">
            <label htmlFor="higher_is_better">良い方向</label>
            <select id="higher_is_better" name="higher_is_better" defaultValue="1">
              <option value="1">大きいほど良い</option>
              <option value="0">小さいほど良い</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="is_ranked">自己ベスト</label>
            <select id="is_ranked" name="is_ranked" defaultValue="1">
              <option value="1">対象にする</option>
              <option value="0">対象にしない</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="sort_order">表示順</label>
            <input id="sort_order" name="sort_order" type="number" inputMode="numeric" defaultValue={nextOrder} required />
          </div>
        </div>
        <button type="submit" className="btn">
          追加する
        </button>
      </form>
    </>
  );
}
