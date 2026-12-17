import { requireStaff, ROLE_LABEL } from "@/lib/auth";
import { listAllUsers } from "@/lib/data";
import { addMember, setMemberActive, updateMember } from "@/actions/staff";
import { Flash } from "@/components/Flash";

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const me = await requireStaff();
  const sp = await searchParams;
  const users = await listAllUsers();

  return (
    <>
      <h1>メンバー管理</h1>
      <Flash msg={sp.msg} error={sp.error} />
      <p className="muted">
        無効化したメンバーはログイン画面・選手一覧・ランキングに表示されなくなります（記録は残ります）。パスワードの登録は不要です。
      </p>

      <h2>メンバーを追加する</h2>
      <form action={addMember} className="card toolbar">
        <div className="field">
          <label htmlFor="name">名前</label>
          <input id="name" name="name" type="text" required placeholder="例：山田 太郎" />
        </div>
        <div className="field">
          <label htmlFor="role">ロール</label>
          <select id="role" name="role" defaultValue="player">
            <option value="player">{ROLE_LABEL.player}</option>
            <option value="staff">{ROLE_LABEL.staff}</option>
            <option value="coach">{ROLE_LABEL.coach}</option>
          </select>
        </div>
        <button type="submit" className="btn">
          追加する
        </button>
      </form>

      <h2>メンバー一覧（{users.filter((u) => u.is_active).length}名が有効）</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>名前</th>
              <th>ロール</th>
              <th>状態</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} style={u.is_active ? undefined : { opacity: 0.6 }}>
                <td>
                  <input form={`m${u.id}`} className="compact" name="name" defaultValue={u.name} required aria-label="名前" style={{ minWidth: 160 }} />
                </td>
                <td>
                  <select form={`m${u.id}`} className="compact" name="role" defaultValue={u.role} aria-label="ロール">
                    <option value="player">{ROLE_LABEL.player}</option>
                    <option value="staff">{ROLE_LABEL.staff}</option>
                    <option value="coach">{ROLE_LABEL.coach}</option>
                  </select>
                </td>
                <td>{u.is_active ? <span className="badge ok">有効</span> : <span className="badge ng">無効</span>}</td>
                <td>
                  <div style={{ display: "flex", gap: 6 }}>
                    <form id={`m${u.id}`} action={updateMember}>
                      <input type="hidden" name="id" value={u.id} />
                      <button type="submit" className="btn small">保存</button>
                    </form>
                    {u.id !== me.id ? (
                      <form action={setMemberActive}>
                        <input type="hidden" name="id" value={u.id} />
                        <input type="hidden" name="active" value={u.is_active ? "0" : "1"} />
                        <button type="submit" className={`btn small ${u.is_active ? "danger" : "secondary"}`}>
                          {u.is_active ? "無効化" : "有効に戻す"}
                        </button>
                      </form>
                    ) : (
                      <span className="muted small">（自分）</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
