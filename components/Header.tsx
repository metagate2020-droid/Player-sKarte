import Link from "next/link";
import { logout } from "@/actions/auth";
import { ROLE_LABEL, type SessionUser } from "@/lib/auth";

export function Header({ user }: { user: SessionUser }) {
  return (
    <header className="header">
      <Link href={user.role === "player" ? "/home" : "/staff"} className="brand">
        プレイヤー<span>カルテ</span>
      </Link>
      <div className="who">
        <span>
          {user.name} <span className="role">（{ROLE_LABEL[user.role]}）</span>
        </span>
        <form action={logout}>
          <button type="submit">ログアウト</button>
        </form>
      </div>
    </header>
  );
}
