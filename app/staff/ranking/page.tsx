import { requireStaff } from "@/lib/auth";
import { RankingView } from "@/components/RankingView";

export default async function StaffRankingPage({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  await requireStaff();
  const { key } = await searchParams;
  return (
    <>
      <h1>チーム内ランキング</h1>
      <RankingView selected={key} basePath="/staff/ranking" />
    </>
  );
}
