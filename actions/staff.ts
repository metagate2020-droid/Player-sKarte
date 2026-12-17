"use server";

import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { BATTING_FIELDS, PITCHING_FIELDS } from "@/lib/constants";
import { dateField, errorText, intId, InputError, numField, parseNum, str, withQuery } from "@/lib/form";

/** 戻り先はスタッフ画面内だけを許可する */
function backTo(fd: FormData, fallback: string): string {
  const v = str(fd, "returnTo");
  return v.startsWith("/staff") && !v.startsWith("//") ? v : fallback;
}

function done(path: string, err: string | null, msg = "saved"): never {
  redirect(withQuery(path, err ? { error: err, msg: undefined } : { msg, error: undefined }));
}

async function assertPlayer(id: number) {
  const rows = await q("SELECT 1 FROM users WHERE id = $1 AND role = 'player'", [id]);
  if (rows.length === 0) throw new InputError("選手が見つかりません");
}

// ---------- S22 フィジカル測定（まとめて入力） ----------
export async function savePhysicalBulk(fd: FormData) {
  const staff = await requireStaff();
  const date = str(fd, "date");
  const itemId = str(fd, "item");
  let err: string | null = null;
  let count = 0;
  try {
    dateField(fd);
    const item = intId(itemId);
    const players = await q<{ id: number; name: string }>(
      "SELECT id, name FROM users WHERE role = 'player' AND is_active = TRUE",
    );
    const ids: number[] = [];
    const values: number[] = [];
    for (const p of players) {
      const raw = str(fd, `v_${p.id}`);
      if (raw === "") continue; // 空欄は保存しない
      ids.push(p.id);
      values.push(parseNum(raw, { label: `${p.name}さんの値` }));
    }
    if (ids.length === 0) throw new InputError("値が1つも入力されていません");
    await q(
      `INSERT INTO physical_records (user_id, item_id, measured_on, value, recorded_by)
       SELECT t.uid, $3, $4, t.val, $5 FROM unnest($1::int[], $2::numeric[]) AS t(uid, val)
       ON CONFLICT (user_id, item_id, measured_on) DO UPDATE SET value = EXCLUDED.value,
         recorded_by = EXCLUDED.recorded_by, updated_at = NOW()`,
      [ids, values, item, date, staff.id],
    );
    count = ids.length;
  } catch (e) {
    err = errorText(e);
  }
  done(withQuery("/staff/physical", { date, item: itemId, count: count || undefined }), err);
}

// ---------- S23 ラプソード ----------
export async function saveRapsodo(fd: FormData) {
  const staff = await requireStaff();
  const date = str(fd, "date");
  const player = str(fd, "player");
  const type = str(fd, "type") === "bat" ? "bat" : "pitch";
  let err: string | null = null;
  try {
    dateField(fd);
    const userId = intId(player);
    await assertPlayer(userId);
    if (type === "pitch") {
      const v = PITCHING_FIELDS.map((f) =>
        f.required ? numField(fd, f.key, { label: f.label }) : numField(fd, f.key, { label: f.label, required: false }),
      );
      await q(
        `INSERT INTO pitching_records (user_id, measured_on, velocity, spin_rate, spin_efficiency,
           vertical_break, horizontal_break, recorded_by) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [userId, date, ...v, staff.id],
      );
    } else {
      const v = BATTING_FIELDS.map((f) =>
        f.required ? numField(fd, f.key, { label: f.label }) : numField(fd, f.key, { label: f.label, required: false }),
      );
      await q(
        `INSERT INTO batting_records (user_id, measured_on, exit_velocity, launch_angle, distance, recorded_by)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [userId, date, ...v, staff.id],
      );
    }
  } catch (e) {
    err = errorText(e);
  }
  done(withQuery("/staff/rapsodo", { date, player, type }), err);
}

// ---------- S21 カルテ詳細での修正・削除 ----------
export async function updatePhysical(fd: FormData) {
  const staff = await requireStaff();
  const back = backTo(fd, "/staff");
  let err: string | null = null;
  try {
    const value = numField(fd, "value", { label: "測定値" });
    await q("UPDATE physical_records SET value = $1, recorded_by = $2, updated_at = NOW() WHERE id = $3", [
      value,
      staff.id,
      intId(fd.get("id")),
    ]);
  } catch (e) {
    err = errorText(e);
  }
  done(back, err);
}

export async function updatePitching(fd: FormData) {
  const staff = await requireStaff();
  const back = backTo(fd, "/staff");
  let err: string | null = null;
  try {
    const v = PITCHING_FIELDS.map((f) =>
      f.required ? numField(fd, f.key, { label: f.label }) : numField(fd, f.key, { label: f.label, required: false }),
    );
    await q(
      `UPDATE pitching_records SET velocity = $1, spin_rate = $2, spin_efficiency = $3, vertical_break = $4,
         horizontal_break = $5, recorded_by = $6, updated_at = NOW() WHERE id = $7`,
      [...v, staff.id, intId(fd.get("id"))],
    );
  } catch (e) {
    err = errorText(e);
  }
  done(back, err);
}

export async function updateBatting(fd: FormData) {
  const staff = await requireStaff();
  const back = backTo(fd, "/staff");
  let err: string | null = null;
  try {
    const v = BATTING_FIELDS.map((f) =>
      f.required ? numField(fd, f.key, { label: f.label }) : numField(fd, f.key, { label: f.label, required: false }),
    );
    await q(
      `UPDATE batting_records SET exit_velocity = $1, launch_angle = $2, distance = $3, recorded_by = $4,
         updated_at = NOW() WHERE id = $5`,
      [...v, staff.id, intId(fd.get("id"))],
    );
  } catch (e) {
    err = errorText(e);
  }
  done(back, err);
}

const STAFF_TABLES: Record<string, string> = {
  physical: "physical_records",
  pitching: "pitching_records",
  batting: "batting_records",
};

export async function deleteStaffRecord(fd: FormData) {
  await requireStaff();
  const back = backTo(fd, "/staff");
  let err: string | null = null;
  try {
    const table = STAFF_TABLES[str(fd, "kind")];
    if (!table) throw new InputError("削除できない記録です");
    await q(`DELETE FROM ${table} WHERE id = $1`, [intId(fd.get("id"))]);
  } catch (e) {
    err = errorText(e).replace("保存", "削除");
  }
  done(back, err, "deleted");
}

// ---------- S24 測定項目管理 ----------
function itemFields(fd: FormData) {
  const name = str(fd, "name").slice(0, 60);
  const unit = str(fd, "unit").slice(0, 20);
  if (!name) throw new InputError("項目名を入力してください");
  if (!unit) throw new InputError("単位を入力してください");
  return {
    name,
    unit,
    higher: str(fd, "higher_is_better") !== "0",
    ranked: str(fd, "is_ranked") === "1",
    order: numField(fd, "sort_order", { label: "表示順", integer: true, min: 0, max: 9999 }),
  };
}

export async function addItem(fd: FormData) {
  const staff = await requireStaff();
  let err: string | null = null;
  try {
    const f = itemFields(fd);
    await q(
      `INSERT INTO measurement_items (name, unit, higher_is_better, is_ranked, sort_order, user_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [f.name, f.unit, f.higher, f.ranked, f.order, staff.id],
    );
  } catch (e) {
    err = errorText(e);
  }
  done("/staff/items", err);
}

export async function updateItem(fd: FormData) {
  await requireStaff();
  let err: string | null = null;
  try {
    const f = itemFields(fd);
    await q(
      `UPDATE measurement_items SET name = $1, unit = $2, higher_is_better = $3, is_ranked = $4,
         sort_order = $5, updated_at = NOW() WHERE id = $6`,
      [f.name, f.unit, f.higher, f.ranked, f.order, intId(fd.get("id"))],
    );
  } catch (e) {
    err = errorText(e);
  }
  done("/staff/items", err);
}

export async function setItemActive(fd: FormData) {
  await requireStaff();
  let err: string | null = null;
  try {
    await q("UPDATE measurement_items SET is_active = $1, updated_at = NOW() WHERE id = $2", [
      str(fd, "active") === "1",
      intId(fd.get("id")),
    ]);
  } catch (e) {
    err = errorText(e);
  }
  done("/staff/items", err);
}

// ---------- S26 メンバー管理 ----------
const ROLES = ["player", "staff", "coach"];

export async function addMember(fd: FormData) {
  await requireStaff();
  let err: string | null = null;
  try {
    const name = str(fd, "name").slice(0, 40);
    const role = str(fd, "role");
    if (!name) throw new InputError("名前を入力してください");
    if (!ROLES.includes(role)) throw new InputError("ロールを選んでください");
    await q("INSERT INTO users (name, role) VALUES ($1, $2)", [name, role]);
  } catch (e) {
    err = errorText(e);
  }
  done("/staff/members", err);
}

export async function updateMember(fd: FormData) {
  const staff = await requireStaff();
  let err: string | null = null;
  try {
    const id = intId(fd.get("id"));
    const name = str(fd, "name").slice(0, 40);
    const role = str(fd, "role");
    if (!name) throw new InputError("名前を入力してください");
    if (!ROLES.includes(role)) throw new InputError("ロールを選んでください");
    if (id === staff.id && role === "player") throw new InputError("自分自身を選手に変更することはできません");
    await q("UPDATE users SET name = $1, role = $2, updated_at = NOW() WHERE id = $3", [name, role, id]);
  } catch (e) {
    err = errorText(e);
  }
  done("/staff/members", err);
}

export async function setMemberActive(fd: FormData) {
  const staff = await requireStaff();
  let err: string | null = null;
  try {
    const id = intId(fd.get("id"));
    const active = str(fd, "active") === "1";
    if (id === staff.id && !active) throw new InputError("自分自身を無効化することはできません");
    await q("UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2", [active, id]);
  } catch (e) {
    err = errorText(e);
  }
  done("/staff/members", err);
}
