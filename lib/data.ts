import "server-only";
import { q } from "./db";
import { BATTING_FIELDS, PITCHING_FIELDS } from "./constants";
import type { Role } from "./session";

// ---------- 型 ----------
export type UserRow = { id: number; name: string; role: Role; is_active: boolean };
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
export async function listActiveUsers(): Promise<UserRow[]> {
  return q<UserRow>(
    "SELECT id, name, role, is_active FROM users WHERE is_active = TRUE ORDER BY name, id",
  );
}

export async function listAllUsers(): Promise<UserRow[]> {
  return q<UserRow>(
    "SELECT id, name, role, is_active FROM users ORDER BY is_active DESC, (role = 'player'), name, id",
  );
}

export async function listActivePlayers(): Promise<UserRow[]> {
  return q<UserRow>(
    "SELECT id, name, role, is_active FROM users WHERE is_active = TRUE AND role = 'player' ORDER BY name, id",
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

// ---------- 記録（1選手分） ----------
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

// ---------- ランキング ----------
export type RankingKey = string; // "item:3" / "pitch:velocity" / "bat:distance"
export type RankingOption = { key: RankingKey; label: string; unit: string; group: string };
export type RankingRow = { user_id: number; name: string; best: number; rank: number };

export async function rankingOptions(): Promise<RankingOption[]> {
  const items = (await listItems()).filter((i) => i.is_ranked);
  return [
    ...items.map((i) => ({ key: `item:${i.id}`, label: i.name, unit: i.unit, group: "フィジカル" })),
    ...PITCHING_FIELDS.filter((f) => f.ranked).map((f) => ({
      key: `pitch:${f.key}`,
      label: f.label,
      unit: f.unit,
      group: "ラプソード投手",
    })),
    ...BATTING_FIELDS.filter((f) => f.ranked).map((f) => ({
      key: `bat:${f.key}`,
      label: f.label,
      unit: f.unit,
      group: "ラプソード打者",
    })),
  ];
}

/** 自己ベストでのチーム内ランキング（有効な選手のみ） */
export async function ranking(key: RankingKey): Promise<RankingRow[]> {
  const [kind, id] = key.split(":");
  if (kind === "item") {
    const itemId = Number(id);
    if (!Number.isInteger(itemId)) return [];
    const items = await q<Item>(`SELECT ${ITEM_COLS} FROM measurement_items WHERE id = $1`, [itemId]);
    const item = items[0];
    if (!item || !item.is_active || !item.is_ranked) return [];
    const agg = item.higher_is_better ? "MAX" : "MIN";
    const order = item.higher_is_better ? "DESC" : "ASC";
    return q<RankingRow>(
      `WITH best AS (
         SELECT r.user_id, ${agg}(r.value)::float8 AS best
         FROM physical_records r JOIN users u ON u.id = r.user_id
         WHERE r.item_id = $1 AND u.is_active = TRUE AND u.role = 'player'
         GROUP BY r.user_id)
       SELECT b.user_id, u.name, b.best, (RANK() OVER (ORDER BY b.best ${order}))::int AS rank
       FROM best b JOIN users u ON u.id = b.user_id
       ORDER BY rank, u.name`,
      [itemId],
    );
  }
  // ラプソードは列名をホワイトリストで確認してからSQLに埋め込む
  const table = kind === "pitch" ? "pitching_records" : kind === "bat" ? "batting_records" : null;
  const fields = kind === "pitch" ? PITCHING_FIELDS : BATTING_FIELDS;
  const field = fields.find((f) => f.key === id && f.ranked);
  if (!table || !field) return [];
  return q<RankingRow>(
    `WITH best AS (
       SELECT r.user_id, MAX(r.${field.key})::float8 AS best
       FROM ${table} r JOIN users u ON u.id = r.user_id
       WHERE r.${field.key} IS NOT NULL AND u.is_active = TRUE AND u.role = 'player'
       GROUP BY r.user_id)
     SELECT b.user_id, u.name, b.best, (RANK() OVER (ORDER BY b.best DESC))::int AS rank
     FROM best b JOIN users u ON u.id = b.user_id
     ORDER BY rank, u.name`,
  );
}

/** 1選手のフィジカル各項目のチーム内順位 */
export async function physicalRanksFor(userId: number): Promise<Map<number, { rank: number; total: number }>> {
  const rows = await q<{ item_id: number; rank: number; total: number }>(
    `WITH best AS (
       SELECT r.item_id, r.user_id,
         CASE WHEN i.higher_is_better THEN MAX(r.value) ELSE MIN(r.value) END AS best,
         i.higher_is_better
       FROM physical_records r
       JOIN users u ON u.id = r.user_id
       JOIN measurement_items i ON i.id = r.item_id
       WHERE u.is_active = TRUE AND u.role = 'player' AND i.is_active = TRUE AND i.is_ranked = TRUE
       GROUP BY r.item_id, r.user_id, i.higher_is_better),
     ranked AS (
       SELECT item_id, user_id,
         (RANK() OVER (PARTITION BY item_id ORDER BY CASE WHEN higher_is_better THEN -best ELSE best END))::int AS rank,
         (COUNT(*) OVER (PARTITION BY item_id))::int AS total
       FROM best)
     SELECT item_id, rank, total FROM ranked WHERE user_id = $1`,
    [userId],
  );
  return new Map(rows.map((r) => [r.item_id, { rank: r.rank, total: r.total }]));
}

// ---------- スタッフ用ダッシュボード ----------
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
