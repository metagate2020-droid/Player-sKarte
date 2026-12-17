import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { getPlayer } from "@/lib/data";
import { KarteView } from "@/components/KarteView";
import { Flash } from "@/components/Flash";

export default async function PlayerKarte({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; item?: string; msg?: string; error?: string }>;
}) {
  await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  const playerId = Number(id);
  if (!Number.isInteger(playerId) || playerId <= 0) notFound();
  const player = await getPlayer(playerId);
  if (!player) notFound();

  return (
    <>
      <p>
        <Link href="/staff">← 選手一覧へ戻る</Link>
      </p>
      <h1>
        {player.name} さんのカルテ {!player.is_active ? <span className="badge ng">無効</span> : null}
      </h1>
      <Flash msg={sp.msg} error={sp.error} />
      <KarteView
        userId={player.id}
        tab={sp.tab ?? "physical"}
        itemParam={sp.item}
        basePath={`/staff/players/${player.id}`}
        mode="staff"
      />
    </>
  );
}
