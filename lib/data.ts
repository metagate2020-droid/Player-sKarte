import "server-only";
import { q } from "./db";
import { BATTING_FIELDS, PITCHING_FIELDS } from "./constants";
import { CAN_LOGIN_SQL } from "./auth";
import type { AgeGroup } from "./constants";
import type { Role } from "./session";

// ---------- 型 ----------
export type UserRow = { id: number; name: string; role: Role; is_active: boolean };
export type MemberRow = UserRow & { age_group: AgeGroup | null; guardian_consented_on: string | null };
export type Item = {
  id: number;
  name: string;
  unit: string;
  higher_is_better: boolean;
  is_ranked: boolean;
  sort_order: number;
  is_active: boolean;
};
export type PhysicalRow = { id: number; item_id: number; measured_on: string; value: number };
export type PitchingRow = {
  id: number;
  measured_on: string;
  velocity: number;
  spin_rate: number | null;
  spin_efficiency: number | null;
  vertical_break: number | null;
  horizontal_break: number | null;
};
export type BattingRow = {
  id: number;
  measured_on: string;
  exit_velocity: number;
  launch_angle: number | null;
  distance: number | null;
};
export type ConditionRow = {
  id: number;
  recorded_on: string;
  fatigue: number;
  sleep_hours: number;
  pain_parts: string[];
  pain_note: string | null;
};
export type MealRow = {
  id: number;
  recorded_on: string;
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
};
export type MobilityRow = {
  id: number;
  checked_on: string;
  shoulder_right_up: boolean;
  shoulder_left_up: boolean;
  thoracic_right: boolean;
  thoracic_left: boolean;
  spine_bridge: boolean;
  hip_butterfly: boolean;
  hip_split_level: number;
};

// ---------- ユーザー ----------
/** ログイン画面に表示するユーザー（ログインできる人だけ） */
export async function listLoginUsers(): Promise<UserRow[]> {
  return q<UserRow>(`SELECT id, name, role, is_active FROM users WHERE ${CAN_LOGIN_SQL} ORDER BY name, id`);
}

export async function listMembers(): Promise<MemberRow[]> {
  return q<MemberRow>(
    `SELECT id, name, role, is_active, age_group,
       to_char(guardian_consented_on, 'YYYY-MM-DD') AS guardian_consented_on
     FROM users WHERE role IN ('player', 'staff') ORDER BY is_active DESC, (role = 'player'), name, id`,
  );
}

export async function getPlayer(id: number): Promise<UserRow | null> {
  const rows = await q<UserRow>(
    "SELECT id, name, role, is_active FROM users WHERE id = $1 AND role = 'player'",
    [id],
  );
  return rows[0] ?? null;
}

// ---------- 測定項目 ----------
const ITEM_COLS = "id, name, unit, higher_is_better, is_ranked, sort_order, is_active";

export async function listItems(activeOnly = true): Promise<Item[]> {
  return q<Item>(
    `SELECT ${ITEM_COLS} FROM measurement_items ${activeOnly ? "WHERE is_active = TRUE" : ""} ORDER BY sort_order, id`,
  );
}

// ---------- 記録（1人分） ----------
export async function physicalRecords(userId: number): Promise<PhysicalRow[]> {
  return q<PhysicalRow>(
    `SELECT id, item_id, to_char(measured_on, 'YYYY-MM-DD') AS measured_on, value::float8 AS value
     FROM physical_records WHERE user_id = $1 ORDER BY measured_on DESC, item_id`,
    [userId],
  );
}

export async function pitchingRecords(userId: number): Promise<PitchingRow[]> {
  return q<PitchingRow>(
    `SELECT id, to_char(measured_on, 'YYYY-MM-DD') AS measured_on, velocity::float8 AS velocity,
       spin_rate::float8 AS spin_rate, spin_efficiency::float8 AS spin_efficiency,
       vertical_break::float8 AS vertical_break, horizontal_break::float8 AS horizontal_break
     FROM pitching_records WHERE user_id = $1 ORDER BY measured_on DESC, id DESC`,
    [userId],
  );
}

export async function battingRecords(userId: number): Promise<BattingRow[]> {
  return q<BattingRow>(
    `SELECT id, to_char(measured_on, 'YYYY-MM-DD') AS measured_on, exit_velocity::float8 AS exit_velocity,
       launch_angle::float8 AS launch_angle, distance::float8 AS distance
     FROM batting_records WHERE user_id = $1 ORDER BY measured_on DESC, id DESC`,
    [userId],
  );
}

const CONDITION_COLS = `id, to_char(recorded_on, 'YYYY-MM-DD') AS recorded_on, fatigue,
  sleep_hours::float8 AS sleep_hours, pain_parts, pain_note`;

export async function conditionRecords(userId: number, limit = 60): Promise<ConditionRow[]> {
  return q<ConditionRow>(
    `SELECT ${CONDITION_COLS} FROM daily_conditions WHERE user_id = $1 ORDER BY recorded_on DESC LIMIT $2`,
    [userId, limit],
  );
}

export async function conditionOn(userId: number, date: string): Promise<ConditionRow | null> {
  const rows = await q<ConditionRow>(
    `SELECT ${CONDITION_COLS} FROM daily_conditions WHERE user_id = $1 AND recorded_on = $2`,
    [userId, date],
  );
  return rows[0] ?? null;
}

const MEAL_COLS = `id, to_char(recorded_on, 'YYYY-MM-DD') AS recorded_on, calories::float8 AS calories,
  protein_g::float8 AS protein_g, fat_g::float8 AS fat_g, carbs_g::float8 AS carbs_g`;

export async function mealRecords(userId: number, limit = 60): Promise<MealRow[]> {
  return q<MealRow>(
    `SELECT ${MEAL_COLS} FROM meal_records WHERE user_id = $1 ORDER BY recorded_on DESC LIMIT $2`,
    [userId, limit],
  );
}

export async function mealOn(userId: number, date: string): Promise<MealRow | null> {
  const rows = await q<MealRow>(
    `SELECT ${MEAL_COLS} FROM meal_records WHERE user_id = $1 AND recorded_on = $2`,
    [userId, date],
  );
  return rows[0] ?? null;
}

export async function mobilityRecords(userId: number, limit = 30): Promise<MobilityRow[]> {
  return q<MobilityRow>(
    `SELECT id, to_char(checked_on, 'YYYY-MM-DD') AS checked_on, shoulder_right_up, shoulder_left_up,
       thoracic_right, thoracic_left, spine_bridge, hip_butterfly, hip_split_level
     FROM mobility_checks WHERE user_id = $1 ORDER BY checked_on DESC LIMIT $2`,
    [userId, limit],
  );
}

// ---------- トレーナー用ダッシュボード ----------
export type DashboardRow = {
  id: number;
  name: string;
  today_condition: boolean;
  today_meal: boolean;
  last_condition_on: string | null;
  fatigue: number | null;
  sleep_hours: number | null;
  pain_parts: string[] | null;
  pain_note: string | null;
  last_mobility_on: string | null;
};

export async function dashboard(today: string, nameFilter: string): Promise<DashboardRow[]> {
  return q<DashboardRow>(
    `SELECT u.id, u.name,
       EXISTS (SELECT 1 FROM daily_conditions c WHERE c.user_id = u.id AND c.recorded_on = $1) AS today_condition,
       EXISTS (SELECT 1 FROM meal_records m WHERE m.user_id = u.id AND m.recorded_on = $1) AS today_meal,
       to_char(lc.recorded_on, 'YYYY-MM-DD') AS last_condition_on,
       lc.fatigue, lc.sleep_hours::float8 AS sleep_hours, lc.pain_parts, lc.pain_note,
       (SELECT to_char(MAX(checked_on), 'YYYY-MM-DD') FROM mobility_checks mc WHERE mc.user_id = u.id) AS last_mobility_on
     FROM users u
     LEFT JOIN LATERAL (
       SELECT recorded_on, fatigue, sleep_hours, pain_parts, pain_note FROM daily_conditions c
       WHERE c.user_id = u.id ORDER BY recorded_on DESC LIMIT 1
     ) lc ON TRUE
     WHERE u.is_active = TRUE AND u.role = 'player' AND ($2 = '' OR u.name ILIKE '%' || $2 || '%')
     ORDER BY u.name, u.id`,
    [today, nameFilter],
  );
}
