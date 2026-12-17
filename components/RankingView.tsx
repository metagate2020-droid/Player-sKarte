import { ranking, rankingOptions } from "@/lib/data";
import { fmt } from "@/lib/format";

/** チーム内ランキング（自己ベスト）。meId を渡すと自分の行を強調する */
export async function RankingView({ selected, basePath, meId }: { selected?: string; basePath: string; meId?: number }) {
  const options = await rankingOptions();
  if (options.length === 0) return <p className="muted">ランキング対象の項目がありません</p>;
  const opt = options.find((o) => o.key === selected) ?? options[0];
  const rows = await ranking(opt.key);
  const me = meId ? rows.find((r) => r.user_id === meId) : undefined;
  const groups = [...new Set(options.map((o) => o.group))];

  return (
    <>
      <form method="get" action={basePath} className="toolbar">
        <div className="field">
          <label htmlFor="key">項目</label>
          <select id="key" name="key" defaultValue={opt.key}>
            {groups.map((g) => (
              <optgroup key={g} label={g}>
                {options
                  .filter((o) => o.group === g)
                  .map((o) => (
                    <option key={o.key} value={o.key}>
                      {o.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
        <button type="submit" className="btn">
          表示
        </button>
      </form>

      <h2>
        {opt.group}：{opt.label}
      </h2>
      <p className="muted">各選手の自己ベストで順位を付けています。</p>

      {meId ? (
        <div className="rank-me">
          {me ? `あなたの順位：${me.rank}位 / ${rows.length}人中` : `あなたの順位：記録なし（${rows.length}人が記録あり）`}
        </div>
      ) : null}

      {rows.length === 0 ? (
        <p className="muted">まだ記録がありません</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th className="num">順位</th>
                <th>選手名</th>
                <th className="num">記録</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.user_id} className={r.user_id === meId ? "me" : undefined}>
                  <td className="num">{r.rank}位</td>
                  <td>{r.name}</td>
                  <td className="num">
                    {fmt(r.best)} {opt.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
