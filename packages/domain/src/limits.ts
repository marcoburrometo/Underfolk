/**
 * Initial limits from the plan. Server-enforced, configurable after testing.
 * None of these may be bypassed by payment.
 */
export const LIMITS = {
  /** Seconds between contributions per account per colony. */
  contributionCooldownSeconds: 120,
  /** Max non-exhausted public resources per colony (atomic world budget). */
  maxActivePublicResources: 20,
  /** Daily global contribution budget per account. */
  dailyContributionsPerAccount: 40,
  /** Initial worker cap per colony. */
  maxWorkers: 300,
} as const;

export type Limits = typeof LIMITS;
