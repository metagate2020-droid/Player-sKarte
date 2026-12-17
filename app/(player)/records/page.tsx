import { requirePlayer } from "@/lib/auth";
import { KarteView } from "@/components/KarteView";
import { Flash } from "@/components/Flash";

export default async function RecordsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; item?: string; msg?: string; error?: string }>;
}) {
  const user = await requirePlayer();
  const sp = await searchParams;
  return (
    <>
      <h1>自分の記録</h1>
      <Flash msg={sp.msg} error={sp.error} />
      <KarteView userId={user.id} tab={sp.tab ?? "physical"} itemParam={sp.item} basePath="/records" mode="player" />
    </>
  );
}
