import type { Progress } from "@/lib/types";
import { LEVELS, levelsInTier, levelsOnTable, tableOf } from "./levels";
import { getTable } from "./tables";
import type { Level, TableId } from "./types";

/**
 * What is open to a player. Shared by the browser, which draws the map, and
 * the server, which enforces it.
 */

/** First Ball and the main table are always open. A side table opens once Plunger Lane is cleared. */
export function tableOpen(table: TableId, progress: Progress): boolean {
  if (getTable(table).kind !== "side") return true;
  return levelsInTier(1).every((level) => Boolean(progress[level.id]));
}

/** On an open table, a level opens once the one before it on that table is cleared. */
export function isUnlocked(level: Level, progress: Progress): boolean {
  const table = tableOf(level);
  if (!tableOpen(table, progress)) return false;
  const levels = levelsOnTable(table);
  const at = levels.indexOf(level);
  return at === 0 || Boolean(progress[levels[at - 1].id]);
}

/** The level after this one on the same table, if there is one. */
export function nextOnTable(level: Level): Level | null {
  const levels = levelsOnTable(tableOf(level));
  return levels[levels.indexOf(level) + 1] ?? null;
}

/** The level before this one on the same table, if there is one. */
export function previousOnTable(level: Level): Level | null {
  const levels = levelsOnTable(tableOf(level));
  return levels[levels.indexOf(level) - 1] ?? null;
}

/** The first level on a table the player has not cleared, or null when the table is done. */
export function nextUncleared(table: TableId, progress: Progress): Level | null {
  return levelsOnTable(table).find((level) => !progress[level.id]) ?? null;
}

/**
 * Where "Continue" goes. A player who started on First Ball and has not
 * touched the main table stays on First Ball until it is done. Everyone else
 * continues the climb, then whatever side-table level is open.
 */
export function continueLevel(progress: Progress): Level {
  const warmup = nextUncleared("first-ball", progress);
  const onWarmup = levelsOnTable("first-ball").some((level) => progress[level.id]);
  const onMain = levelsOnTable("main").some((level) => progress[level.id]);
  if (warmup && onWarmup && !onMain) return warmup;
  const climb = nextUncleared("main", progress);
  if (climb) return climb;
  const open = LEVELS.find((level) => !progress[level.id] && isUnlocked(level, progress));
  return open ?? LEVELS[LEVELS.length - 1];
}
