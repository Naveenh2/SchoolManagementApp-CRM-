import { redirect } from "next/navigation";
import { getAuthUser, ROLE_DEFAULT_PATH } from "@/lib/auth";
import { triggerGamificationEvent } from "@/lib/gamification/gamification";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AuthRedirectPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");

  let xpGained = 0;

  // Trigger login gamification event (students only; pass user context to avoid second getAuthUser call)
  try {
    if (user.role === "student") {
      const existingState = await prisma.studentGamificationState.findUnique({
        where: { student_id: user.userId },
        select: { total_xp: true }
      });
      const oldXp = existingState?.total_xp ?? 0;

      const result = await triggerGamificationEvent("LOGIN", {
        userId: user.userId
      });
      
      const newXp = result?.totalXp ?? oldXp;
      xpGained = Math.max(0, newXp - oldXp);

      logger.info(`Login gamification event triggered for user ${user.userId}. XP Gained: ${xpGained}`);
    }
  } catch (err) {
    logger.error(
      `Failed to trigger login gamification event: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  let redirectUrl = ROLE_DEFAULT_PATH[user.role];
  if (xpGained > 0) {
    redirectUrl += `?xpGained=${xpGained}`;
  }

  redirect(redirectUrl);
}
