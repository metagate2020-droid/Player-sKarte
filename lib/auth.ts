import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { q } from "./db";
import { missingEnv } from "./env";
import { decodeSession, SESSION_COOKIE, type Role } from "./session";

export type SessionUser = { id: number; name: string; role: Role };

export function isStaffRole(role: Role): boolean {
  return role === "staff" || role === "coach";
}

/** Cookieを検証し、有効なユーザーならその情報を返す */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (missingEnv().length > 0) return null; // 設定不足の時は画面側でメッセージを表示する
  const store = await cookies();
  const payload = decodeSession(store.get(SESSION_COOKIE)?.value);
  if (!payload) return null;
  const rows = await q<SessionUser>(
    "SELECT id, name, role FROM users WHERE id = $1 AND is_active = TRUE",
    [payload.uid],
  );
  return rows[0] ?? null;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** 選手専用画面。スタッフが開いたらスタッフ画面へ */
export async function requirePlayer(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "player") redirect("/staff");
  return user;
}

/** スタッフ専用画面。選手が開いたら選手のホームへ */
export async function requireStaff(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isStaffRole(user.role)) redirect("/home");
  return user;
}

export function homePathFor(role: Role): string {
  return isStaffRole(role) ? "/staff" : "/home";
}

export const ROLE_LABEL: Record<Role, string> = {
  player: "選手",
  staff: "スタッフ",
  coach: "コーチ・監督",
};
