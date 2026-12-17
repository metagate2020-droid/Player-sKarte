import { requirePlayer } from "@/lib/auth";
import { mealOn } from "@/lib/data";
import { fullDate, isValidDate, todayJst } from "@/lib/date";
import { fmt, pfcRatio } from "@/lib/format";
import { saveMeal } from "@/actions/player";
import { Flash } from "@/components/Flash";
import { DatePicker } from "@/components/DatePicker";

const FIELDS = [
  { key: "calories", label: "総摂取カロリー", unit: "kcal" },
  { key: "protein_g", label: "たんぱく質（P）", unit: "g" },
  { key: "fat_g", label: "脂質（F）", unit: "g" },
  { key: "carbs_g", label: "炭水化物（C）", unit: "g" },
] as const;

export default async function MealPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; msg?: string; error?: string }>;
}) {
  const user = await requirePlayer();
  const sp = await searchParams;
  const today = todayJst();
  const date = isValidDate(sp.date) ? sp.date : today;
  const current = await mealOn(user.id, date);
  const ratio = current ? pfcRatio(current.protein_g, current.fat_g, current.carbs_g) : null;

  return (
    <>
      <h1>食事入力</h1>
      <p className="muted">カロミルやあすけん等のアプリで計算した、1日の合計の数値を入力してください。</p>
      <Flash msg={sp.msg} error={sp.error} />
      <DatePicker path="/meal" date={date} today={today} />

      {current && ratio ? (
        <div className="card">
          <strong>{fullDate(date)} のPFCバランス（カロリー比）</strong>
          <div className="grid" style={{ marginTop: 8 }}>
            <div className="stat">
              <div className="label">たんぱく質 P</div>
              <div className="value">{ratio.p}%</div>
            </div>
            <div className="stat">
              <div className="label">脂質 F</div>
              <div className="value">{ratio.f}%</div>
            </div>
            <div className="stat">
              <div className="label">炭水化物 C</div>
              <div className="value">{ratio.c}%</div>
            </div>
          </div>
          <p className="hint">P・Cは1gあたり4kcal、Fは1gあたり9kcalで計算しています。</p>
        </div>
      ) : null}
      {current ? <p className="muted">この日はすでに入力済みです。保存すると上書きされます。</p> : null}

      <form action={saveMeal} className="card" key={date}>
        <input type="hidden" name="date" value={date} />
        {FIELDS.map((f) => (
          <div className="field" key={f.key}>
            <label htmlFor={f.key}>{f.label}</label>
            <div className="with-unit">
              <input
                id={f.key}
                name={f.key}
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                required
                defaultValue={current ? fmt(current[f.key]) : ""}
              />
              <span>{f.unit}</span>
            </div>
          </div>
        ))}
        <button type="submit" className="btn block">
          保存する
        </button>
      </form>
    </>
  );
}
