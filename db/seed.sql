-- プレイヤーカルテ 初期データ投入SQL
-- 必ず schema.sql を実行した「後」に、Neon の SQL Editor で実行してください。
-- 何度実行しても同じデータが重複して増えることはありません。
-- ※ パスワードや合言葉は保存しません（合言葉は Vercel の環境変数 APP_SHARED_PASSWORD で管理します）。

-- サンプルユーザー（選手2名・スタッフ2名）
INSERT INTO users (name, role)
SELECT v.name, v.role
FROM (VALUES
  ('サンプル選手A', 'player'),
  ('サンプル選手B', 'player'),
  ('トレーナー高橋', 'staff'),
  ('監督', 'coach')
) AS v(name, role)
WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.name = v.name);

-- フィジカル測定項目（初期8項目）
INSERT INTO measurement_items (name, unit, higher_is_better, is_ranked, sort_order, user_id)
SELECT v.name, v.unit, v.higher_is_better, v.is_ranked, v.sort_order,
       (SELECT id FROM users WHERE name = 'トレーナー高橋' ORDER BY id LIMIT 1)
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
WHERE NOT EXISTS (SELECT 1 FROM measurement_items m WHERE m.name = v.name);
