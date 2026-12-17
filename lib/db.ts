import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { requireEnv } from "./env";

let client: NeonQueryFunction<false, false> | null = null;

function sql() {
  if (!client) client = neon(requireEnv("DATABASE_URL"));
  return client;
}

/** パラメータ付きSQLを実行して行を返す（$1, $2 ... で値を渡す） */
export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const rows = await sql().query(text, params);
  return rows as T[];
}
