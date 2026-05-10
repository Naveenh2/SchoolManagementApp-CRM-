/**
* Base value for exponential AI query cost calculation.
* Formula: Math.pow(CHAT_COST_BASE, Math.pow(2, beyondIndex))
*/
export const CHAT_COST_BASE = 4;

/**
* Calculates the XP cost for a query made after the free daily limit is reached.
* 
* @param beyondIndex - 0-based index of how many queries beyond the limit have been made today.
* @returns The XP cost for the current query.
*/
export function calculateQueryCost(beyondIndex: number): number {
  return Math.pow(CHAT_COST_BASE, Math.pow(2, beyondIndex));
}

/**
* Free daily AI query limit.
* Configurable via environment variable DAILY_QUERY_LIMIT.
*/
export const DAILY_QUERY_LIMIT = Number(process.env.DAILY_QUERY_LIMIT) || 20;
 