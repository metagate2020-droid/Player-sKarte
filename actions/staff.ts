"use server";

import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { dateField, errorText, intId, InputError, numField, str, withQuery } from "@/lib/form";

// トレーナーは利用者の記録を閲覧するだけなので、記録を変更する処理はここに置かない

function done(path: string, err: string | null): never {
  redirect(withQuery(path, err ? { error: err } : { msg: "saved" }));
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

// ---------- S26 利用者管理 ----------
function nameField(fd: FormData): string {
  const name = str(fd, "name").slice(0, 40);
  if (!name) throw new InputError("表示名を入力してください");
  return name;
}

function ageFields(fd: FormData): { age: "adult" | "minor"; consentedOn: string | null } {
  const age = str(fd, "age_group");
  if (age !== "adult" && age !== "minor") throw new InputError("年齢区分を選んでください");
  const consentedOn = age === "minor" && str(fd, "guardian_consented_on") ? dateField(fd, "guardian_consented_on") : null;
  return { age, consentedOn };
}

/** 有効なユーザーと同じ表示名は使えない（ログイン画面で見分けがつかなくなるため） */
async function assertNameFree(name: string, exceptId = 0) {
  const rows = await q("SELECT 1 FROM users WHERE name = $1 AND is_active = TRUE AND id <> $2", [name, exceptId]);
  if (rows.length > 0) throw new InputError(`「${name}」はすでに使われています。別の表示名にしてください`);
}

async function findMember(id: number) {
  const rows = await q<{ name: string; role: string; is_active: boolean }>(
    "SELECT name, role, is_active FROM users WHERE id = $1 AND role IN ('player', 'staff')",
    [id],
  );
  if (!rows[0]) throw new InputError("利用者が見つかりません");
  return rows[0];
}

export async function addMember(fd: FormData) {
  await requireStaff();
  let err: string | null = null;
  try {
    const name = nameField(fd);
    const { age, consentedOn } = ageFields(fd);
    await assertNameFree(name);
    await q("INSERT INTO users (name, role, age_group, guardian_consented_on) VALUES ($1, 'player', $2, $3)", [
      name,
      age,
      consentedOn,
    ]);
  } catch (e) {
    err = errorText(e);
  }
  done("/staff/members", err);
}

export async function updateMember(fd: FormData) {
  await requireStaff();
  let err: string | null = null;
  try {
    const id = intId(fd.get("id"));
    const name = nameField(fd);
    const member = await findMember(id);
    if (member.is_active) await assertNameFree(name, id);
    if (member.role === "player") {
      const { age, consentedOn } = ageFields(fd);
      await q(
        "UPDATE users SET name = $1, age_group = $2, guardian_consented_on = $3, updated_at = NOW() WHERE id = $4",
        [name, age, consentedOn, id],
      );
    } else {
      await q("UPDATE users SET name = $1, updated_at = NOW() WHERE id = $2", [name, id]);
    }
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
    const member = await findMember(id);
    if (active) await assertNameFree(member.name, id);
    await q("UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2", [active, id]);
  } catch (e) {
    err = errorText(e);
  }
  done("/staff/members", err);
}
