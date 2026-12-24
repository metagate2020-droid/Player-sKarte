import { redirect } from "next/navigation";
import { login } from "@/actions/auth";
import { getSessionUser, homePathFor } from "@/lib/auth";
import { listLoginUsers } from "@/lib/data";
import { Flash } from "@/components/Flash";
import { missingEnv } from "@/lib/env";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; u?: string }> }) {
  if (missingEnv().length > 0) return null; // ルートのレイアウトが設定不足のメッセージを表示する
  const me = await getSessionUser();
  if (me) redirect(homePathFor(me.role));
  const { error, u } = await searchParams;
  const users = await listLoginUsers();
  const staff = users.filter((x) => x.role === "staff");
  const players = users.filter((x) => x.role === "player");

  return (
    <main className="container">
      <div className="login-box">
        <div className="login-title">
          <div className="logo">
            プレイヤー<span>カルテ</span>
          </div>
          <div className="muted">野球選手のためのコンディション記録</div>
        </div>
        <p className="notice">テスト運用中：実際の体調・健康データは登録しないでください</p>
        <Flash error={error} />
        <form action={login} className="card">
          <div className="field">
            <label htmlFor="userId">名前</label>
            <select id="userId" name="userId" required defaultValue={u ?? ""}>
              <option value="" disabled>
                名前を選んでください
              </option>
              {players.length > 0 && (
                <optgroup label="利用者">
                  {players.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </optgroup>
              )}
              {staff.length > 0 && (
                <optgroup label="トレーナー">
                  {staff.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
          <div className="field">
            <label htmlFor="password">合言葉</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" />
          </div>
          <button type="submit" className="btn block">
            ログイン
          </button>
        </form>
      </div>
    </main>
  );
}
