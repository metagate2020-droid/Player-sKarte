-- プレイヤーカルテ テーブル作成SQL
-- Neon の SQL Editor に全文を貼り付けて「Run」を押してください。
-- 何度実行してもエラーにはなりません。前の版のデータベースにそのまま実行しても、記録は消えません。

CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  role        TEXT NOT NULL CHECK (role IN ('player', 'staff', 'coach')),
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 個人利用版で追加した列（adult＝18歳以上 / minor＝18歳未満、保護者の同意を確認した日）
ALTER TABLE users ADD COLUMN IF NOT EXISTS age_group TEXT CHECK (age_group IN ('adult', 'minor'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_consented_on DATE;

CREATE TABLE IF NOT EXISTS measurement_items (
  id                SERIAL PRIMARY KEY,
  name              TEXT NOT NULL,
  unit              TEXT NOT NULL,
  higher_is_better  BOOLEAN NOT NULL DEFAULT TRUE,
  is_ranked         BOOLEAN NOT NULL DEFAULT TRUE, -- 自己ベスト対象か
  sort_order        INTEGER NOT NULL DEFAULT 0,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  user_id           INTEGER NOT NULL REFERENCES users(id),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS physical_records (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id),
  item_id      INTEGER NOT NULL REFERENCES measurement_items(id),
  measured_on  DATE NOT NULL,
  value        NUMERIC NOT NULL,
  recorded_by  INTEGER NOT NULL REFERENCES users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, item_id, measured_on)
);

CREATE TABLE IF NOT EXISTS pitching_records (
  id                SERIAL PRIMARY KEY,
  user_id           INTEGER NOT NULL REFERENCES users(id),
  measured_on       DATE NOT NULL,
  velocity          NUMERIC NOT NULL,
  spin_rate         NUMERIC,
  spin_efficiency   NUMERIC,
  vertical_break    NUMERIC,
  horizontal_break  NUMERIC,
  recorded_by       INTEGER NOT NULL REFERENCES users(id),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS batting_records (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES users(id),
  measured_on    DATE NOT NULL,
  exit_velocity  NUMERIC NOT NULL,
  launch_angle   NUMERIC,
  distance       NUMERIC,
  recorded_by    INTEGER NOT NULL REFERENCES users(id),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS daily_conditions (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id),
  recorded_on  DATE NOT NULL,
  fatigue      INTEGER NOT NULL CHECK (fatigue BETWEEN 1 AND 5),
  sleep_hours  NUMERIC NOT NULL,
  pain_parts   TEXT[] NOT NULL DEFAULT '{}',
  pain_note    TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, recorded_on)
);

CREATE TABLE IF NOT EXISTS meal_records (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id),
  recorded_on  DATE NOT NULL,
  calories     NUMERIC NOT NULL,
  protein_g    NUMERIC NOT NULL,
  fat_g        NUMERIC NOT NULL,
  carbs_g      NUMERIC NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, recorded_on)
);

CREATE TABLE IF NOT EXISTS mobility_checks (
  id                 SERIAL PRIMARY KEY,
  user_id            INTEGER NOT NULL REFERENCES users(id),
  checked_on         DATE NOT NULL,
  shoulder_right_up  BOOLEAN NOT NULL,
  shoulder_left_up   BOOLEAN NOT NULL,
  thoracic_right     BOOLEAN NOT NULL,
  thoracic_left      BOOLEAN NOT NULL,
  spine_bridge       BOOLEAN NOT NULL,
  hip_butterfly      BOOLEAN NOT NULL,
  hip_split_level    INTEGER NOT NULL CHECK (hip_split_level BETWEEN 0 AND 3),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, checked_on)
);

CREATE INDEX IF NOT EXISTS idx_physical_user ON physical_records (user_id, measured_on);
CREATE INDEX IF NOT EXISTS idx_pitching_user ON pitching_records (user_id, measured_on);
CREATE INDEX IF NOT EXISTS idx_batting_user ON batting_records (user_id, measured_on);
CREATE INDEX IF NOT EXISTS idx_conditions_date ON daily_conditions (recorded_on);
CREATE INDEX IF NOT EXISTS idx_meals_date ON meal_records (recorded_on);
CREATE INDEX IF NOT EXISTS idx_mobility_user ON mobility_checks (user_id, checked_on);
