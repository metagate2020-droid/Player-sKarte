import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { requireEnv } from "./env";

export const SESSION_COOKIE = "pk_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 14; // 14日

export type Role = "player" | "staff" | "coach";
export type SessionPayload = { uid: number; role: Role; exp: number };

function sign(data: string): string {
  return createHmac("sha256", requireEnv("SESSION_SECRET")).update(data).digest("base64url");
}

/** ユーザーIDとroleを署名付きの文字列にする（改ざんすると検証に失敗する） */
export function encodeSession(uid: number, role: Role): string {
  const payload: SessionPayload = { uid, role, exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${sign(data)}`;
}

export function decodeSession(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = Buffer.from(sign(data));
  const actual = Buffer.from(sig);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString()) as SessionPayload;
    if (typeof payload.uid !== "number" || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

/** 合言葉の照合（長さの違いからも推測されにくい比較） */
export function checkSharedPassword(input: string): boolean {
  const secret = requireEnv("APP_SHARED_PASSWORD");
  const a = createHmac("sha256", "pk").update(input).digest();
  const b = createHmac("sha256", "pk").update(secret).digest();
  return timingSafeEqual(a, b);
}
