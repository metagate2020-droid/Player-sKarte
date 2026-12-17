"use server";

import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { requirePlayer } from "@/lib/auth";
import { PAIN_PARTS, MOBILITY_BOOL_ITEMS } from "@/lib/constants";
import { dateField, errorText, intId, InputError, numField, str, withQuery } from "@/lib/form";

// 選手の入力は、必ずセッションのユーザーID（自分）で保存する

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

const OWN_TABLES: Record<string, string> = {
  condition: "daily_conditions",
  meal: "meal_records",
  mobility: "mobility_checks",
};

/** 自分で入力した体調・食事・可動域の記録を削除する */
export async function deleteOwnRecord(fd: FormData) {
  const user = await requirePlayer();
  const kind = str(fd, "kind");
  const table = OWN_TABLES[kind];
  let err: string | null = null;
  try {
    if (!table) throw new InputError("削除できない記録です");
    await q(`DELETE FROM ${table} WHERE id = $1 AND user_id = $2`, [intId(fd.get("id")), user.id]);
  } catch (e) {
    err = errorText(e).replace("保存", "削除");
  }
  redirect(withQuery("/records", { tab: kind, ...(err ? { error: err } : { msg: "deleted" }) }));
}
