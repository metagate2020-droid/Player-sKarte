import { requirePlayer } from "@/lib/auth";
import { Header } from "@/components/Header";
import { Nav } from "@/components/Nav";

const LINKS = [
  { href: "/home", label: "ホーム" },
  { href: "/condition", label: "体調入力" },
  { href: "/meal", label: "食事入力" },
  { href: "/mobility", label: "可動域チェック" },
  { href: "/records", label: "自分の記録" },
  { href: "/ranking", label: "ランキング" },
];

export default async function PlayerLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePlayer();
  return (
    <>
      <Header user={user} />
      <Nav links={LINKS} />
      <main className="container">{children}</main>
    </>
  );
}
