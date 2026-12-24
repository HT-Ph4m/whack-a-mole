import type { Config } from './types.ts';

export const DEFAULT_CONFIG: Config = {
    holeCount: 9,
    countdownMs: 3000,
    roundMs: 30000,
    hitLingerMs: 150,
    weights: {
        normal: 70,
        bonus: 20,
        bomb: 10,
    },
    points: {
        normal: 10,
        bonus: 20,
        bomb: -15,
    },
    maxDtMs: 100,
    spawnEveryMs: 800,
    moleTtlMs: 1200,
};