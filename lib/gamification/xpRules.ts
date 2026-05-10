import { unstable_cache, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

/**
 * XP rule amounts: **`XpRule` table only** at runtime (`getCachedXpRules`). Populate via seed, migrations, or admin.
 * Missing `activity_type` keys resolve to `0`.
 */
export function xpPoints(rules: Record<string, number>, activityType: string): number {
  return rules[activityType] ?? 0;
}

/** Invalidate cached XP amounts after changing `XpRule` rows (e.g. from an admin action). */
export function revalidateXpRulesCache(): void {
  revalidateTag("xp-rules", "max");
}

/**
 * Loads all rows from `XpRule` into a map (`activity_type` → `xp_points`).
 * No code-side defaults — the database is the single source of truth.
 */
export const getCachedXpRules = unstable_cache(
  async () => {
    try {
      const rows = await prisma.xpRule.findMany();

      logger.info(`[getCachedXpRules] Loaded ${rows.length} rules from XpRule`);

      return rows.reduce<Record<string, number>>((acc, rule) => {
        acc[rule.activity_type] = rule.xp_points;
        return acc;
      }, {});
    } catch (error) {
      logger.error(`[getCachedXpRules] Error fetching XpRule: ${JSON.stringify(error)}`);
      return {};
    }
  },
  ["xp-rules-cache"],
  {
    revalidate: 3600,
    tags: ["xp-rules"],
  },
);
