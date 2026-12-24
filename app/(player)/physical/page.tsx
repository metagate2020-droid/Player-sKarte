import Link from "next/link";
import { requirePlayer } from "@/lib/auth";
import { listItems, physicalRecords } from "@/lib/data";
import { isValidDate, todayJst } from "@/lib/date";
import { savePhysical } from "@/actions/player";
import { Flash } from "@/components/Flash";
import { DatePicker } from "@/components/DatePicker";

export default async function PhysicalPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; msg?: string; error?: string }>;
}) {
  const user = await requirePlayer();
  const sp = await searchParams;
  const today = todayJst();
  const date = isValidDate(sp.date) ? sp.date : today;
  const [items, records] = await Promise.all([listItems(), physicalRecords(user.id)]);
  const valueOf = new Map(records.filter((r) => r.measured_on === date).map((r) => [r.item_id, r.value]));

  return (
    <>
      <h1>フィジカル入力</h1>
      <p className="muted">測定した項目だけ入力してください。空欄の項目は保存されません。</p>
      <Flash msg={sp.msg} error={sp.error} />
      <DatePicker path="/physical" date={date} today={today} />

      {items.length === 0 ? (
        <p className="muted">入力できる測定項目がまだありません。</p>
      ) : (
        <form action={savePhysical} className="card" key={date}>
          <input type="hidden" name="date" value={date} />
          {items.map((i) => (
            <div className="field" key={i.id}>
              <label htmlFor={`v_${i.id}`}>{i.name}</label>
              <div className="with-unit">
                <input
                  id={`v_${i.id}`}
                  name={`v_${i.id}`}
                  type="number"
                  inputMode="decimal"
                  step="any"
                  defaultValue={valueOf.get(i.id) ?? ""}
                />
                <span>{i.unit}</span>
              </div>
            </div>
          ))}
          <button type="submit" className="btn block">
            保存する
          </button>
        </form>
      )}
      <p className="muted">
        すでに入力済みの項目は上書きされます。記録を消したい時は <Link href="/records?tab=physical">自分の記録</Link>{" "}
        から削除してください。
      </p>
    </>
  );
}
