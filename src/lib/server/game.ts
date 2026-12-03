import "server-only";
import { getLevel } from "@/content/levels";
import type { Level } from "@/content/types";
import { isUnlocked, nextOnTable } from "@/content/unlock";
import { HINT_ORDER, scoreAttempt, type HintKind, type ScoreSheet } from "@/lib/scoring";
import type { Attempt, LeaderboardRow, LevelRecord, Progress } from "@/lib/types";
import { AuthError, type User } from "./auth";
import { getStore } from "./store";

const ATTEMPT_SECONDS = 60 * 60 * 12;
const LEADERBOARD = "lb:total";
const LEADERBOARD_META = "lb:meta";

export class GameError extends AuthError {}

export async function getProgress(userId: string): Promise<Progress> {
  return getStore().hgetall<LevelRecord>(`progress:${userId}`);
}

/** level id -> times solved in practice mode. */
export async function getPractice(userId: string): Promise<Record<string, number>> {
  return getStore().hgetall<number>(`practice:${userId}`);
}

/** Notes a practice solve. Any level can be practised, open or not, and it never touches the score. */
export async function recordPractice(user: User, levelId: unknown): Promise<number> {
  const level = mustGetLevel(levelId);
  return getStore().hincr(`practice:${user.id}`, level.id);
}

export const totalScore = (progress: Progress): number =>
  Object.values(progress).reduce((sum, record) => sum + record.best, 0);

function mustGetLevel(levelId: unknown): Level {
  const level = typeof levelId === "string" ? getLevel(levelId) : undefined;
  if (!level) throw new GameError("No such level.", 404);
  return level;
}

async function mustBeUnlocked(level: Level, userId: string): Promise<Progress> {
  const progress = await getProgress(userId);
  if (!isUnlocked(level, progress)) throw new GameError("That level is not open yet. Clear the one before it on its table first.", 403);
  return progress;
}

const attemptKey = (userId: string) => `attempt:${userId}`;

export async function getAttempt(userId: string): Promise<Attempt | null> {
  return getStore().get<Attempt>(attemptKey(userId));
}

/**
 * Starts the clock on a level, or resumes the attempt already running on it
 * so that reloading the page never resets the timer.
 */
export async function startAttempt(user: User, levelId: unknown, restart: boolean): Promise<Attempt> {
  const level = mustGetLevel(levelId);
  await mustBeUnlocked(level, user.id);
  const store = getStore();
  const running = await getAttempt(user.id);
  if (running && running.levelId === level.id && !restart) return running;
  const attempt: Attempt = { levelId: level.id, startedAt: Date.now(), hints: [], misses: 0 };
  await store.set(attemptKey(user.id), attempt, ATTEMPT_SECONDS);
  return attempt;
}

/**
 * The attempt already running on a level, if there is one. Opening a level
 * shows its briefing first and must not start the clock, so this only looks.
 */
export async function peekAttempt(user: User, levelId: unknown): Promise<{ attempt: Attempt | null; levelId: string }> {
  const level = mustGetLevel(levelId);
  await mustBeUnlocked(level, user.id);
  const running = await getAttempt(user.id);
  return { attempt: running && running.levelId === level.id ? running : null, levelId: level.id };
}

async function mustGetAttempt(user: User, level: Level): Promise<Attempt> {
  const attempt = await getAttempt(user.id);
  if (!attempt || attempt.levelId !== level.id) throw new GameError("That attempt is no longer running. Reload the level.", 409);
  return attempt;
}

export async function buyHint(user: User, levelId: unknown, kind: unknown): Promise<Attempt> {
  const level = mustGetLevel(levelId);
  if (!HINT_ORDER.includes(kind as HintKind)) throw new GameError("No such hint.");
  const attempt = await mustGetAttempt(user, level);
  if (!attempt.hints.includes(kind as HintKind)) {
    attempt.hints.push(kind as HintKind);
    await getStore().set(attemptKey(user.id), attempt, ATTEMPT_SECONDS);
  }
  return attempt;
}

export async function recordMiss(user: User, levelId: unknown): Promise<Attempt> {
  const level = mustGetLevel(levelId);
  const attempt = await mustGetAttempt(user, level);
  attempt.misses = Math.min(attempt.misses + 1, 99);
  await getStore().set(attemptKey(user.id), attempt, ATTEMPT_SECONDS);
  return attempt;
}

export interface ClearResult {
  sheet: ScoreSheet;
  /** The player's best on this level before this clear, or null on a first clear. */
  previousBest: number | null;
  isBest: boolean;
  total: number;
  /** 1-based leaderboard position. */
  place: number;
  nextLevelId: string | null;
}

export async function clearLevel(user: User, levelId: unknown, code: unknown): Promise<ClearResult> {
  const level = mustGetLevel(levelId);
  const progress = await mustBeUnlocked(level, user.id);
  const attempt = await mustGetAttempt(user, level);
  const store = getStore();

  const elapsedSeconds = (Date.now() - attempt.startedAt) / 1000;
  // Nobody reads, types and passes a level in under three seconds.
  if (elapsedSeconds < 3) throw new GameError("That was faster than the machine can score. Try again.", 429);

  const sheet = scoreAttempt(level, elapsedSeconds, attempt.hints, attempt.misses);
  const previous = progress[level.id];
  const isBest = !previous || sheet.total > previous.best;
  const record: LevelRecord = {
    best: isBest ? sheet.total : previous.best,
    lamps: Math.max(sheet.lamps, previous?.lamps ?? 0) as 1 | 2 | 3,
    bestSeconds: previous ? Math.min(previous.bestSeconds, Math.round(elapsedSeconds)) : Math.round(elapsedSeconds),
    clears: (previous?.clears ?? 0) + 1,
  };
  progress[level.id] = record;

  const total = totalScore(progress);
  const cleared = Object.keys(progress).length;
  const lamps = Object.values(progress).reduce((sum, r) => sum + r.lamps, 0);
  const meta: Omit<LeaderboardRow, "place" | "score"> = { id: user.id, name: user.name, cleared, lamps };

  await Promise.all([
    store.hset(`progress:${user.id}`, level.id, record),
    store.zadd(LEADERBOARD, total, user.id),
    store.hset(LEADERBOARD_META, user.id, meta),
    store.del(attemptKey(user.id)),
    typeof code === "string" && code.length <= 20_000
      ? store.hset(`solutions:${user.id}`, level.id, code)
      : Promise.resolve(),
  ]);

  const rank = await store.zrank(LEADERBOARD, user.id);
  return {
    sheet,
    previousBest: previous?.best ?? null,
    isBest,
    total,
    place: (rank ?? 0) + 1,
    nextLevelId: nextOnTable(level)?.id ?? null,
  };
}

export async function savedSolution(userId: string, levelId: string): Promise<string | null> {
  return getStore().hget<string>(`solutions:${userId}`, levelId);
}

export async function leaderboard(count: number): Promise<LeaderboardRow[]> {
  const store = getStore();
  const top = await store.ztop(LEADERBOARD, count);
  const metas = await store.hmget<Omit<LeaderboardRow, "place" | "score">>(
    LEADERBOARD_META,
    top.map((t) => t.member),
  );
  return top.map((entry, i) => ({
    place: i + 1,
    score: entry.score,
    id: entry.member,
    name: metas[i]?.name ?? entry.member,
    cleared: metas[i]?.cleared ?? 0,
    lamps: metas[i]?.lamps ?? 0,
  }));
}

/** 1-based position, or null if the player has not scored yet. */
export async function placeOf(userId: string): Promise<number | null> {
  const rank = await getStore().zrank(LEADERBOARD, userId);
  return rank === null ? null : rank + 1;
}

export async function playerCount(): Promise<number> {
  return getStore().zcard(LEADERBOARD);
}
