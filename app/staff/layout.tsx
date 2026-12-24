import { requireStaff } from "@/lib/auth";
import { Header } from "@/components/Header";
import { Nav } from "@/components/Nav";

const LINKS = [
  { href: "/staff", label: "利用者一覧" },
  { href: "/staff/items", label: "測定項目管理" },
  { href: "/staff/members", label: "利用者管理" },
];

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  return (
    <>
      <Header user={user} />
      <Nav links={LINKS} />
      <main className="container wide">{children}</main>
    </>
  );
}
