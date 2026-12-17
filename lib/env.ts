// サーバー専用の環境変数。NEXT_PUBLIC_ を付けないため、ブラウザには送られません。
export const REQUIRED_ENV = ["DATABASE_URL", "APP_SHARED_PASSWORD", "SESSION_SECRET"] as const;
export type EnvName = (typeof REQUIRED_ENV)[number];

export function missingEnv(): EnvName[] {
  return REQUIRED_ENV.filter((name) => !process.env[name] || process.env[name]!.trim() === "");
}

export function requireEnv(name: EnvName): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(`環境変数 ${name} が設定されていません`);
  }
  return value.trim();
}
