import { buildRunConfig, LOCKED_JOKER_IDS, roundTarget, type RunConfig } from '@naipes/engine';

export const WEEKLY_CHALLENGES = ['one_hand', 'seal_fair'] as const;
export type WeeklyChallenge = (typeof WEEKLY_CHALLENGES)[number];

const MONDAY = Date.UTC(1970, 0, 5);
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** UTC Monday rollover. A seed continues to identify its week after the rotation. */
export function weeklyNumber(now = new Date()): number {
  return Math.floor((now.getTime() - MONDAY) / WEEK_MS);
}

export function weeklySeed(week: number, challenge: WeeklyChallenge): string {
  return `SEMANA-${week}-${challenge === 'one_hand' ? 'U' : 'S'}`;
}

export function weeklyConfig(challenge: WeeklyChallenge): RunConfig {
  const config = buildRunConfig();
  const shared = { ...config, challenge, unlockedJokers: LOCKED_JOKER_IDS };
  return challenge === 'one_hand'
    ? {
        ...shared,
        hands: 1,
        discards: config.discards + 2,
        anteTargets: config.anteTargets.map((target) => roundTarget(target * 0.72)),
      }
    : shared;
}

export function weeklyConfigForSeed(seed: string): RunConfig | undefined {
  const suffix = /^SEMANA-\d+-([US])$/.exec(seed)?.[1];
  return suffix ? weeklyConfig(suffix === 'U' ? 'one_hand' : 'seal_fair') : undefined;
}
