import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { q } from "./db";
import { missingEnv } from "./env";
import { decodeSession, SESSION_COOKIE, type Role } from "./session";

export type SessionUser = { id: number; name: string; role: Role };

/**
 * ログインを許可する条件（users テーブルに対するSQL）。
 * 有効なユーザーで、18歳未満の利用者は保護者の同意が確認済みであること。
 */
export const CAN_LOGIN_SQL = `is_active = TRUE AND (role = 'staff' OR (role = 'player'
  AND (age_group IS DISTINCT FROM 'minor' OR guardian_consented_on IS NOT NULL)))`;

export function isStaffRole(role: Role): boolean {
  return role === "staff";
}

/** Cookieを検証し、有効なユーザーならその情報を返す */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (missingEnv().length > 0) return null; // 設定不足の時は画面側でメッセージを表示する
  const store = await cookies();
  const payload = decodeSession(store.get(SESSION_COOKIE)?.value);
  if (!payload) return null;
  const rows = await q<SessionUser>(
    `SELECT id, name, role FROM users WHERE id = $1 AND ${CAN_LOGIN_SQL}`,
    [payload.uid],
  );
  return rows[0] ?? null;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** 利用者専用画面。トレーナーが開いたら利用者一覧へ */
export async function requirePlayer(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "player") redirect("/staff");
  return user;
}

/** トレーナー専用画面。利用者が開いたら自分のホームへ */
export async function requireStaff(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isStaffRole(user.role)) redirect("/home");
  return user;
}

export function homePathFor(role: Role): string {
  return isStaffRole(role) ? "/staff" : "/home";
}

export const ROLE_LABEL: Record<Role, string> = {
  player: "利用者",
  staff: "トレーナー",
};
