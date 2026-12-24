"use server";

import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { requirePlayer } from "@/lib/auth";
import { BATTING_FIELDS, MOBILITY_BOOL_ITEMS, PAIN_PARTS, PITCHING_FIELDS } from "@/lib/constants";
import { dateField, errorText, intId, InputError, numField, str, withQuery } from "@/lib/form";

// 記録の保存・修正・削除は、必ずセッションのユーザーID（自分）のデータに限定する

export async function saveCondition(fd: FormData) {
  const user = await requirePlayer();
  let date = str(fd, "date");
  let err: string | null = null;
  try {
    date = dateField(fd);
    const fatigue = numField(fd, "fatigue", { label: "疲労度", min: 1, max: 5, integer: true });
    const sleep = numField(fd, "sleep_hours", { label: "睡眠時間", min: 0, max: 24 });
    const parts = fd
      .getAll("pain_parts")
      .map(String)
      .filter((p): p is (typeof PAIN_PARTS)[number] => (PAIN_PARTS as readonly string[]).includes(p));
    const note = str(fd, "pain_note").slice(0, 200) || null;
    await q(
      `INSERT INTO daily_conditions (user_id, recorded_on, fatigue, sleep_hours, pain_parts, pain_note)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id, recorded_on) DO UPDATE SET fatigue = EXCLUDED.fatigue,
         sleep_hours = EXCLUDED.sleep_hours, pain_parts = EXCLUDED.pain_parts,
         pain_note = EXCLUDED.pain_note, updated_at = NOW()`,
      [user.id, date, fatigue, sleep, parts, note],
    );
  } catch (e) {
    err = errorText(e);
  }
  redirect(withQuery("/condition", { date, ...(err ? { error: err } : { msg: "saved" }) }));
}

export async function saveMeal(fd: FormData) {
  const user = await requirePlayer();
  let date = str(fd, "date");
  let err: string | null = null;
  try {
    date = dateField(fd);
    const kcal = numField(fd, "calories", { label: "総摂取カロリー", min: 0, max: 20000 });
    const p = numField(fd, "protein_g", { label: "たんぱく質", min: 0, max: 2000 });
    const f = numField(fd, "fat_g", { label: "脂質", min: 0, max: 2000 });
    const c = numField(fd, "carbs_g", { label: "炭水化物", min: 0, max: 5000 });
    await q(
      `INSERT INTO meal_records (user_id, recorded_on, calories, protein_g, fat_g, carbs_g)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id, recorded_on) DO UPDATE SET calories = EXCLUDED.calories,
         protein_g = EXCLUDED.protein_g, fat_g = EXCLUDED.fat_g, carbs_g = EXCLUDED.carbs_g, updated_at = NOW()`,
      [user.id, date, kcal, p, f, c],
    );
  } catch (e) {
    err = errorText(e);
  }
  redirect(withQuery("/meal", { date, ...(err ? { error: err } : { msg: "saved" }) }));
}

export async function saveMobility(fd: FormData) {
  const user = await requirePlayer();
  let date = str(fd, "date");
  let err: string | null = null;
  try {
    date = dateField(fd);
    const values = MOBILITY_BOOL_ITEMS.map((item) => {
      const v = str(fd, item.key);
      if (v !== "1" && v !== "0") throw new InputError(`${item.part}（${item.label}）の〇×を選んでください`);
      return v === "1";
    });
    const split = numField(fd, "hip_split_level", { label: "開脚の段階", min: 0, max: 3, integer: true });
    await q(
      `INSERT INTO mobility_checks (user_id, checked_on, shoulder_right_up, shoulder_left_up, thoracic_right,
         thoracic_left, spine_bridge, hip_butterfly, hip_split_level)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (user_id, checked_on) DO UPDATE SET shoulder_right_up = EXCLUDED.shoulder_right_up,
         shoulder_left_up = EXCLUDED.shoulder_left_up, thoracic_right = EXCLUDED.thoracic_right,
         thoracic_left = EXCLUDED.thoracic_left, spine_bridge = EXCLUDED.spine_bridge,
         hip_butterfly = EXCLUDED.hip_butterfly, hip_split_level = EXCLUDED.hip_split_level, updated_at = NOW()`,
      [user.id, date, ...values, split],
    );
  } catch (e) {
    err = errorText(e);
  }
  redirect(withQuery("/mobility", err ? { date, error: err } : { msg: "saved" }));
}

// ---------- S16 フィジカル ----------
export async function savePhysical(fd: FormData) {
  const user = await requirePlayer();
  let date = str(fd, "date");
  let err: string | null = null;
  try {
    date = dateField(fd);
    const items = await q<{ id: number; name: string }>("SELECT id, name FROM measurement_items WHERE is_active = TRUE");
    const ids: number[] = [];
    const values: number[] = [];
    for (const item of items) {
      const value = numField(fd, `v_${item.id}`, { label: item.name, required: false });
      if (value === null) continue; // 空欄は保存しない
      ids.push(item.id);
      values.push(value);
    }
    if (ids.length === 0) throw new InputError("値が1つも入力されていません");
    await q(
      `INSERT INTO physical_records (user_id, item_id, measured_on, value, recorded_by)
       SELECT $3, t.item_id, $4, t.val, $3 FROM unnest($1::int[], $2::numeric[]) AS t(item_id, val)
       ON CONFLICT (user_id, item_id, measured_on) DO UPDATE SET value = EXCLUDED.value,
         recorded_by = EXCLUDED.recorded_by, updated_at = NOW()`,
      [ids, values, user.id, date],
    );
  } catch (e) {
    err = errorText(e);
  }
  redirect(withQuery("/physical", { date, ...(err ? { error: err } : { msg: "saved" }) }));
}

// ---------- S17 ラプソード ----------
function rapsodoValues(fd: FormData, fields: readonly { key: string; label: string; required: boolean }[]) {
  return fields.map((f) =>
    f.required ? numField(fd, f.key, { label: f.label }) : numField(fd, f.key, { label: f.label, required: false }),
  );
}

export async function saveRapsodo(fd: FormData) {
  const user = await requirePlayer();
  let date = str(fd, "date");
  const type = str(fd, "type") === "bat" ? "bat" : "pitch";
  let err: string | null = null;
  try {
    date = dateField(fd);
    if (type === "pitch") {
      await q(
        `INSERT INTO pitching_records (user_id, recorded_by, measured_on, velocity, spin_rate, spin_efficiency,
           vertical_break, horizontal_break) VALUES ($1, $1, $2, $3, $4, $5, $6, $7)`,
        [user.id, date, ...rapsodoValues(fd, PITCHING_FIELDS)],
      );
    } else {
      await q(
        `INSERT INTO batting_records (user_id, recorded_by, measured_on, exit_velocity, launch_angle, distance)
         VALUES ($1, $1, $2, $3, $4, $5)`,
        [user.id, date, ...rapsodoValues(fd, BATTING_FIELDS)],
      );
    }
  } catch (e) {
    err = errorText(e);
  }
  redirect(withQuery("/rapsodo", { date, type, ...(err ? { error: err } : { msg: "saved" }) }));
}

// ---------- S14 自分の記録の修正・削除 ----------
function backToRecords(fd: FormData, tab: string, result: { error: string } | { msg: string }): never {
  const item = Number(str(fd, "item"));
  redirect(withQuery("/records", { tab, item: Number.isInteger(item) && item > 0 ? item : undefined, ...result }));
}

/** 対象の記録がない（または他の人の記録の）場合はエラーにする */
function assertFound(rows: unknown[]) {
  if (rows.length === 0) throw new InputError("記録が見つかりません");
}

export async function updateOwnRecord(fd: FormData) {
  const user = await requirePlayer();
  const kind = str(fd, "kind");
  let err: string | null = null;
  try {
    const id = intId(fd.get("id"));
    if (kind === "physical") {
      assertFound(
        await q(
          `UPDATE physical_records SET value = $3, recorded_by = $2, updated_at = NOW()
           WHERE id = $1 AND user_id = $2 RETURNING id`,
          [id, user.id, numField(fd, "value", { label: "測定値" })],
        ),
      );
    } else if (kind === "pitching") {
      assertFound(
        await q(
          `UPDATE pitching_records SET velocity = $3, spin_rate = $4, spin_efficiency = $5, vertical_break = $6,
             horizontal_break = $7, recorded_by = $2, updated_at = NOW()
           WHERE id = $1 AND user_id = $2 RETURNING id`,
          [id, user.id, ...rapsodoValues(fd, PITCHING_FIELDS)],
        ),
      );
    } else if (kind === "batting") {
      assertFound(
        await q(
          `UPDATE batting_records SET exit_velocity = $3, launch_angle = $4, distance = $5, recorded_by = $2,
             updated_at = NOW()
           WHERE id = $1 AND user_id = $2 RETURNING id`,
          [id, user.id, ...rapsodoValues(fd, BATTING_FIELDS)],
        ),
      );
    } else {
      throw new InputError("修正できない記録です");
    }
  } catch (e) {
    err = errorText(e);
  }
  backToRecords(fd, kind, err ? { error: err } : { msg: "saved" });
}

const OWN_TABLES = new Map([
  ["physical", "physical_records"],
  ["pitching", "pitching_records"],
  ["batting", "batting_records"],
  ["condition", "daily_conditions"],
  ["meal", "meal_records"],
  ["mobility", "mobility_checks"],
]);

export async function deleteOwnRecord(fd: FormData) {
  const user = await requirePlayer();
  const kind = str(fd, "kind");
  let err: string | null = null;
  try {
    const table = OWN_TABLES.get(kind);
    if (!table) throw new InputError("削除できない記録です");
    assertFound(
      await q(`DELETE FROM ${table} WHERE id = $1 AND user_id = $2 RETURNING id`, [intId(fd.get("id")), user.id]),
    );
  } catch (e) {
    err = errorText(e).replace("保存", "削除");
  }
  backToRecords(fd, kind, err ? { error: err } : { msg: "deleted" });
}
