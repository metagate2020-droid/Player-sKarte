"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { CAN_LOGIN_SQL, homePathFor } from "@/lib/auth";
import { checkSharedPassword, encodeSession, SESSION_COOKIE, SESSION_MAX_AGE, type Role } from "@/lib/session";
import { errorText } from "@/lib/form";

export async function login(formData: FormData) {
  const userId = Number(formData.get("userId"));
  const password = String(formData.get("password") ?? "");
  let dest = "/login?error=" + encodeURIComponent("名前を選んでください");

  if (Number.isInteger(userId) && userId > 0) {
    try {
      if (!checkSharedPassword(password)) {
        dest = `/login?error=${encodeURIComponent("合言葉が違います")}&u=${userId}`;
      } else {
        const rows = await q<{ id: number; role: Role }>(
          `SELECT id, role FROM users WHERE id = $1 AND ${CAN_LOGIN_SQL}`,
          [userId],
        );
        const user = rows[0];
        if (!user) {
          dest = "/login?error=" + encodeURIComponent("このユーザーはログインできません");
        } else {
          const store = await cookies();
          store.set(SESSION_COOKIE, encodeSession(user.id, user.role), {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: SESSION_MAX_AGE,
          });
          dest = homePathFor(user.role);
        }
      }
    } catch (e) {
      dest = "/login?error=" + encodeURIComponent(errorText(e).replace("保存", "ログイン"));
    }
  }
  redirect(dest);
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
