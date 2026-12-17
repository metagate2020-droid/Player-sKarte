import { requirePlayer } from "@/lib/auth";
import { RankingView } from "@/components/RankingView";

export default async function RankingPage({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const user = await requirePlayer();
  const { key } = await searchParams;
  return (
    <>
      <h1>チーム内ランキング</h1>
      <RankingView selected={key} basePath="/ranking" meId={user.id} />
    </>
  );
}
