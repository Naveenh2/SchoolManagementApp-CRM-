import { NextResponse } from "next/server";
import { rollupClassSubjectXpFromTopicProgress } from "@/lib/gamification/rollupClassSubjectXp";

/**
 * Daily job: refresh class-subject leaderboard totals from topic progress.
 * Secure with `Authorization: Bearer <CRON_SECRET>` or `?secret=<CRON_SECRET>`.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured" },
      { status: 503 },
    );
  }

  const auth = request.headers.get("authorization");
  const url = new URL(request.url);
  const querySecret = url.searchParams.get("secret");
  const bearer = auth?.startsWith("Bearer ") ? auth.slice(7) : null;

  if (bearer !== secret && querySecret !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await rollupClassSubjectXpFromTopicProgress();
    return NextResponse.json({
      ok: true,
      aggregateRows: result.aggregateRows,
      at: new Date().toISOString(),
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Rollup failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
