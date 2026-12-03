import { tierOf } from "@/content/tiers";
import type { Level } from "@/content/types";

/**
 * Scoring rules. Shared by the browser (to draw the draining hurry-up) and the
 * server (which decides the real score from its own clock).
 */

export type HintKind = "nudge" | "pattern" | "xray" | "blueprint";

export const HINT_ORDER: HintKind[] = ["nudge", "pattern", "xray", "blueprint"];

export const HINTS: Record<HintKind, { name: string; cost: number; pitch: string }> = {
  nudge: { name: "Nudge", cost: 0.08, pitch: "One sentence that points at the idea." },
  pattern: { name: "Pattern Lamp", cost: 0.1, pitch: "Lights the technique on the pattern board." },
  xray: { name: "X-Ray", cost: 0.15, pitch: "Watch the technique run, step by step." },
  blueprint: { name: "Blueprint", cost: 0.22, pitch: "The whole approach in plain English." },
};

/** Ball save: the hurry-up does not drain while you read the problem. */
export const BALL_SAVE_SECONDS = 20;
/** The hurry-up never drains below this share of the level's value. */
export const FLOOR = 0.25;
/** Each failed SUBMIT costs this share. RUN is free. */
export const MISS_COST = 0.03;
/** Bonus for clearing on the first submit. */
export const SKILL_SHOT_BONUS = 0.1;
/** Bonus for clearing without buying a hint. */
export const CLEAN_GLASS_BONUS = 0.1;
/** A clear is always worth at least this share. */
export const MIN_AWARD = 0.1;

/** Pinball scores always end in a zero. */
export const roundScore = (n: number): number => Math.round(n / 10) * 10;

/** Seconds the hurry-up takes to fall from full value to the floor. */
export const drainSeconds = (parSeconds: number): number => parSeconds * 2.5;

/** The hurry-up value at a moment in the attempt. */
export function hurryUpValue(base: number, parSeconds: number, elapsedSeconds: number): number {
  const t = Math.min(1, Math.max(0, (elapsedSeconds - BALL_SAVE_SECONDS) / drainSeconds(parSeconds)));
  return roundScore(base * (1 - (1 - FLOOR) * t));
}

/**
 * First Ball is for people writing their first lines of code: its value never
 * drains, its hints are free and a missed submit costs nothing.
 */
export const isWarmup = (level: Level): boolean => level.tier === 0;
export const drains = (level: Level): boolean => !isWarmup(level);

/** What a level is worth at a moment in the attempt, before hints and misses. */
export function valueAt(level: Level, elapsedSeconds: number): number {
  const base = tierOf(level.tier).base;
  return drains(level) ? hurryUpValue(base, level.parSeconds, elapsedSeconds) : base;
}

export const hintCost = (base: number, kind: HintKind): number => roundScore(base * HINTS[kind].cost);

/** What a hint costs on a level. */
export const hintPrice = (level: Level, kind: HintKind): number => (isWarmup(level) ? 0 : hintCost(tierOf(level.tier).base, kind));

/** What a missed submit costs on a level. */
export const missPrice = (level: Level): number => (isWarmup(level) ? 0 : roundScore(tierOf(level.tier).base * MISS_COST));

/** What the level is worth right now: its value at this moment, less what hints and misses have cost. Never below the minimum award. */
export function worthNow(level: Level, hints: HintKind[], misses: number, elapsedSeconds: number): number {
  const base = tierOf(level.tier).base;
  const spent = hints.reduce((sum, kind) => sum + hintPrice(level, kind), 0) + missPrice(level) * misses;
  return Math.max(roundScore(base * MIN_AWARD), valueAt(level, elapsedSeconds) - spent);
}

export interface ScoreSheet {
  base: number;
  elapsedSeconds: number;
  /** Hurry-up value at the moment of the clear. */
  hurryUp: number;
  hints: HintKind[];
  hintCost: number;
  misses: number;
  missCost: number;
  /** Bonus points, 0 when not earned. */
  skillShot: number;
  cleanGlass: number;
  total: number;
  /** 1 to 3 lamps. */
  lamps: 1 | 2 | 3;
}

export function scoreAttempt(level: Level, elapsedSeconds: number, hints: HintKind[], misses: number): ScoreSheet {
  const base = tierOf(level.tier).base;
  const hurryUp = valueAt(level, elapsedSeconds);
  const hintTotal = hints.reduce((sum, kind) => sum + hintPrice(level, kind), 0);
  const missTotal = missPrice(level) * misses;
  const skillShot = misses === 0 ? roundScore(base * SKILL_SHOT_BONUS) : 0;
  const cleanGlass = hints.length === 0 ? roundScore(base * CLEAN_GLASS_BONUS) : 0;
  const earned = Math.max(roundScore(base * MIN_AWARD), hurryUp - hintTotal - missTotal);
  const total = earned + skillShot + cleanGlass;
  const share = total / base;
  return {
    base,
    elapsedSeconds,
    hurryUp,
    hints,
    hintCost: hintTotal,
    misses,
    missCost: missTotal,
    skillShot,
    cleanGlass,
    total,
    lamps: share >= 0.85 ? 3 : share >= 0.5 ? 2 : 1,
  };
}

/** 1250000 -> "1,250,000" */
export const formatScore = (n: number): string => Math.round(n).toLocaleString("en-US");

/** 754 -> "12:34" */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Title earned by the number of levels cleared, out of `total` levels. */
export function rankTitle(cleared: number, total: number): string {
  if (cleared <= 0) return "Walk-in";
  const share = cleared / total;
  if (share >= 1) return "Wizard";
  if (share >= 0.8) return "Multiball Ace";
  if (share >= 0.6) return "Ramp Runner";
  if (share >= 0.4) return "Sharpshooter";
  if (share >= 0.2) return "Flipper";
  return "Rookie";
}
