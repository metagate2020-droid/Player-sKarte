-- プレイヤーカルテ 初期データ投入SQL
-- 必ず schema.sql を実行した「後」に、Neon の SQL Editor で実行してください。
-- 何度実行しても同じデータが重複して増えることはありません。
-- ※ パスワードや合言葉は保存しません（合言葉は Vercel の環境変数 APP_SHARED_PASSWORD で管理します）。

-- トレーナー（1人も登録されていない場合だけ追加）
INSERT INTO users (name, role)
SELECT 'トレーナー高橋', 'staff'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE role = 'staff');

-- サンプル利用者（1人も登録されていない場合だけ追加）
INSERT INTO users (name, role, age_group, guardian_consented_on)
SELECT v.name, 'player', v.age_group, v.consented_on
FROM (VALUES
  ('サンプル選手A', 'adult', NULL::date),
  ('サンプル選手B', 'minor', CURRENT_DATE)
) AS v(name, age_group, consented_on)
WHERE NOT EXISTS (SELECT 1 FROM users WHERE role = 'player');

-- 前の版で登録したサンプル利用者に、年齢区分を設定する
UPDATE users SET age_group = 'adult', updated_at = NOW()
WHERE name = 'サンプル選手A' AND role = 'player' AND age_group IS NULL;
UPDATE users SET age_group = 'minor', guardian_consented_on = CURRENT_DATE, updated_at = NOW()
WHERE name = 'サンプル選手B' AND role = 'player' AND age_group IS NULL;

-- 前の版の「監督」など、廃止したロール（coach）のユーザーを無効化する（データは消えません）
UPDATE users SET is_active = FALSE, updated_at = NOW()
WHERE role = 'coach' AND is_active = TRUE;

-- フィジカル測定項目（初期8項目。1件も登録されていない場合だけ追加）
INSERT INTO measurement_items (name, unit, higher_is_better, is_ranked, sort_order, user_id)
SELECT v.name, v.unit, v.higher_is_better, v.is_ranked, v.sort_order,
       (SELECT id FROM users WHERE role = 'staff' ORDER BY id LIMIT 1)
FROM (VALUES
  ('体重', 'kg', TRUE, FALSE, 1),
  ('30mスプリント', '秒', FALSE, TRUE, 2),
  ('10mスプリント', '秒', FALSE, TRUE, 3),
  ('立ち幅跳び', 'm', TRUE, TRUE, 4),
  ('立ち三段跳び', 'm', TRUE, TRUE, 5),
  ('バウンディング7歩', 'm', TRUE, TRUE, 6),
  ('メディシンボール3kg真上投げ（滞空時間）', '秒', TRUE, TRUE, 7),
  ('メディシンボール3kgバックスロー', 'm', TRUE, TRUE, 8)
) AS v(name, unit, higher_is_better, is_ranked, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM measurement_items);
