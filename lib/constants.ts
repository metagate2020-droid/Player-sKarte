export const PAIN_PARTS = ["肩", "肘", "腰", "膝", "股関節", "足首", "その他"] as const;

export const FATIGUE_LABEL: Record<number, string> = {
  1: "1：元気",
  2: "2：少し疲れ",
  3: "3：疲れている",
  4: "4：かなり疲れ",
  5: "5：とても疲れている",
};

export const MOBILITY_BOOL_ITEMS = [
  {
    key: "shoulder_right_up",
    part: "肩",
    label: "右手が上・左手が下",
    howto: "背中側で、右手を上から・左手を下から回して、両手の指先がつくかどうか。つけば〇。",
  },
  {
    key: "shoulder_left_up",
    part: "肩",
    label: "左手が上・右手が下",
    howto: "反対に、左手を上から・右手を下から回して、両手の指先がつくかどうか。つけば〇。",
  },
  {
    key: "thoracic_right",
    part: "胸郭",
    label: "右側",
    howto: "四つ這いになり、右手を頭の後ろに置く。目線は下のまま、右肘をどんどん上へ。肘が垂直（90度）を超えれば〇。",
  },
  {
    key: "thoracic_left",
    part: "胸郭",
    label: "左側",
    howto: "同じく左手を頭の後ろに置き、目線は下のまま左肘を上へ。肘が垂直（90度）を超えれば〇。",
  },
  {
    key: "spine_bridge",
    part: "背骨",
    label: "ブリッジ",
    howto: "ブリッジをした時、膝がつま先より内側にあれば〇、外側にあれば×。",
  },
  {
    key: "hip_butterfly",
    part: "股関節",
    label: "あぐら姿勢",
    howto: "足の裏を合わせて座り、おでこがつま先につき、かつ両膝が地面につけば〇。どちらかができなければ×。",
  },
] as const;

export type MobilityBoolKey = (typeof MOBILITY_BOOL_ITEMS)[number]["key"];

export const SPLIT_LEVELS: Record<number, string> = {
  0: "0：両手がつかない",
  1: "1：両手がつく",
  2: "2：肘がつく",
  3: "3：おでこがつく",
};

export const SPLIT_HOWTO =
  "開脚して、まず両手が地面につくか。両手がつけば次は肘がつくか、肘がつけば次におでこがつくか、の段階で判定。";

export const MOBILITY_INTERVAL_DAYS = 14;

/** ラプソードの項目（自己ベスト対象は ranked: true） */
export const PITCHING_FIELDS = [
  { key: "velocity", label: "球速", unit: "km/h", required: true, ranked: true },
  { key: "spin_rate", label: "回転数", unit: "rpm", required: false, ranked: true },
  { key: "spin_efficiency", label: "回転効率", unit: "%", required: false, ranked: true },
  { key: "vertical_break", label: "縦変化", unit: "cm", required: false, ranked: false },
  { key: "horizontal_break", label: "横変化", unit: "cm", required: false, ranked: false },
] as const;

export const BATTING_FIELDS = [
  { key: "exit_velocity", label: "打球速度", unit: "km/h", required: true, ranked: true },
  { key: "launch_angle", label: "打球角度", unit: "度", required: false, ranked: false },
  { key: "distance", label: "飛距離", unit: "m", required: false, ranked: true },
] as const;

export type AgeGroup = "adult" | "minor";

export const AGE_GROUP_LABEL: Record<AgeGroup, string> = {
  adult: "18歳以上",
  minor: "18歳未満",
};
