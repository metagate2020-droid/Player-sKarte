import { requireStaff } from "@/lib/auth";
import { listMembers, type MemberRow } from "@/lib/data";
import { AGE_GROUP_LABEL } from "@/lib/constants";
import { todayJst } from "@/lib/date";
import { addMember, setMemberActive, updateMember } from "@/actions/staff";
import { Flash } from "@/components/Flash";

function Status({ u }: { u: MemberRow }) {
  if (!u.is_active) return <span className="badge ng">無効</span>;
  if (u.age_group === "minor" && !u.guardian_consented_on) return <span className="badge alert">同意未確認</span>;
  return <span className="badge ok">有効</span>;
}

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const me = await requireStaff();
  const sp = await searchParams;
  const today = todayJst();
  const members = await listMembers();
  const players = members.filter((u) => u.role === "player");
  const staff = members.filter((u) => u.role === "staff");

  const actions = (u: MemberRow) => (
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
  );
  const nameInput = (u: MemberRow) => (
    <input form={`m${u.id}`} type="text" className="compact" name="name" defaultValue={u.name} maxLength={40} required aria-label="表示名" style={{ minWidth: 160 }} />
  );

  return (
    <>
      <h1>利用者管理</h1>
      <Flash msg={sp.msg} error={sp.error} />
      <p className="notice">
        表示名はログイン画面で他の人にも見えます。本名ではなく、ニックネームの登録をおすすめします。
      </p>
      <p className="muted">
        無効化した利用者は、ログイン画面と利用者一覧に表示されなくなります（記録は残ります）。パスワードの登録は不要です。
      </p>

      <h2>利用者を追加する</h2>
      <form action={addMember} className="card">
        <div className="toolbar">
          <div className="field">
            <label htmlFor="name">表示名</label>
            <input id="name" name="name" type="text" maxLength={40} required placeholder="例：タロウ" />
          </div>
          <div className="field">
            <label htmlFor="age_group">年齢区分</label>
            <select id="age_group" name="age_group" defaultValue="" required>
              <option value="" disabled>選んでください</option>
              <option value="adult">{AGE_GROUP_LABEL.adult}</option>
              <option value="minor">{AGE_GROUP_LABEL.minor}</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="guardian_consented_on">
              保護者の同意を確認した日 <span className="hint">（18歳未満のみ）</span>
            </label>
            <input id="guardian_consented_on" name="guardian_consented_on" type="date" max={today} />
          </div>
          <button type="submit" className="btn">
            追加する
          </button>
        </div>
        <p className="hint" style={{ margin: 0 }}>
          18歳未満の利用者は、保護者の同意を確認した日を登録するまでログインできません。
        </p>
      </form>

      <h2>利用者一覧（{players.filter((u) => u.is_active).length}名が有効）</h2>
      {players.length === 0 ? (
        <p className="muted">利用者がまだ登録されていません</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>表示名</th>
                <th>年齢区分</th>
                <th>保護者の同意を確認した日</th>
                <th>状態</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {players.map((u) => (
                <tr key={u.id} style={u.is_active ? undefined : { opacity: 0.6 }}>
                  <td>{nameInput(u)}</td>
                  <td>
                    <select form={`m${u.id}`} className="compact" name="age_group" defaultValue={u.age_group ?? ""} required aria-label="年齢区分">
                      <option value="" disabled>年齢区分 未設定</option>
                      <option value="adult">{AGE_GROUP_LABEL.adult}</option>
                      <option value="minor">{AGE_GROUP_LABEL.minor}</option>
                    </select>
                  </td>
                  <td>
                    <input form={`m${u.id}`} className="compact" name="guardian_consented_on" type="date" max={today} defaultValue={u.guardian_consented_on ?? ""} aria-label="保護者の同意を確認した日" />
                  </td>
                  <td>
                    <Status u={u} />
                  </td>
                  <td>{actions(u)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>トレーナー</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>表示名</th>
              <th>状態</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((u) => (
              <tr key={u.id} style={u.is_active ? undefined : { opacity: 0.6 }}>
                <td>{nameInput(u)}</td>
                <td>
                  <Status u={u} />
                </td>
                <td>{actions(u)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
