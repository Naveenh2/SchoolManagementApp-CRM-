import { prisma } from "../prisma";
import { DAILY_QUERY_LIMIT } from "./config";
/**
* Analyzes the AI utilization of a user based on their ChatLimit record.
* 
* node --env-file=.env --import tsx scripts/analyze-user.ts 6
* 
* @param userId The ID of the user to analyze.
* @returns An object containing utilization metrics.
*/
export async function analyzeUserAIUtilization(userId: number) {
  const chatLimit = await prisma.userChatLimit.findUnique({
    where: { userId },
  });
  if (!chatLimit) {
    return {
      userId,
      total_requests: 0,
      total_beyond_limit: 0,
      requests_today: 0,
      utilization_today_percent: 0,
      avg_requests_per_day: 0,
      days_active: 0,
      last_query_at: null,
      first_query_at: null,
    };
  }
  const {
    total_requests_overall,
    total_queries_beyond_limit,
    total_requests_today,
    first_query_at,
    last_query_at,
  } = chatLimit;
  // Calculate days since first query
  const now = new Date();
  const first = first_query_at ? new Date(first_query_at) : now;
  // Calculate difference in days (min 1 to avoid division by zero)
  const diffTime = Math.abs(now.getTime() - first.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;
  const avgRequestsPerDay = total_requests_overall / diffDays;
  // Total utilization relative to the cumulative daily limit
  const totalPossibleFreeQueries = diffDays * DAILY_QUERY_LIMIT;
  const totalUtilizationPercent = (total_requests_overall / (totalPossibleFreeQueries || 1)) * 100;
  // Daily utilization relative to the base limit
  const utilizationTodayPercent = (total_requests_today / (DAILY_QUERY_LIMIT || 1)) * 100;
  return {
    userId,
    total_requests: total_requests_overall,
    total_beyond_limit: total_queries_beyond_limit,
    requests_today: total_requests_today,
    utilization_today_percent: Number(utilizationTodayPercent.toFixed(2)),
    total_utilization_percent: Number(totalUtilizationPercent.toFixed(2)),
    avg_requests_per_day: Number(avgRequestsPerDay.toFixed(2)),
    days_active: diffDays,
    last_query_at: last_query_at,
    first_query_at: first_query_at,
  };
}
 
 