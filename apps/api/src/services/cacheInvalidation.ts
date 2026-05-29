import { delPattern } from './redis.js';

/**
 * Deletes all Redis cache keys for a given user.
 * Call this after any PUT /user/profile so the next AI call
 * picks up the freshly saved preferences.
 */
export async function invalidateUserCache(userId: string): Promise<void> {
  await Promise.all([
    delPattern(`meal-suggestions:${userId}:*`),
    delPattern(`day-flow:${userId}:*`),
    delPattern(`kids-activities:${userId}:*`),
    delPattern(`festival-plan:${userId}:*`),
  ]);
}
