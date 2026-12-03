import { getPrimer, primerForPattern, type Primer, type PrimerId } from "./primers";
import type { Level } from "./types";

/**
 * What to read before each level: the background it assumes, never its trick.
 *
 * A list names the language features and data structures a level leans on.
 * It leaves out the page for the level's own pattern, because naming the
 * technique is what the Pattern Lamp hint sells. `npm run validate:primers`
 * enforces that.
 */
export const PREP: Record<string, PrimerId[]> = {
  // Plunger Lane
  fizzbuzz: ["functions", "loops", "conditionals", "arithmetic"],
  "reverse-string": ["functions", "strings", "loops"],
  "count-vowels": ["strings", "loops", "conditionals"],
  "find-max": ["lists", "loops", "conditionals"],
  "is-palindrome": ["strings", "loops", "conditionals"],
  fibonacci: ["functions", "loops", "arithmetic"],
  // Bumpers
  "two-sum": ["lists", "dicts", "big-o"],
  "valid-anagram": ["strings", "dicts", "big-o"],
  "contains-duplicate": ["lists", "sets", "big-o"],
  "valid-parentheses": ["strings", "lists", "dicts"],
  "best-time-to-trade": ["lists", "loops", "big-o"],
  "binary-search": ["lists", "loops", "big-o"],
  // Ramps
  "max-subarray": ["lists", "loops", "big-o"],
  "longest-unique-substring": ["strings", "sets", "big-o"],
  "group-anagrams": ["strings", "lists", "dicts"],
  "product-except-self": ["lists", "loops", "big-o"],
  "merge-intervals": ["lists", "conditionals", "big-o"],
  "top-k-frequent": ["lists", "dicts", "big-o"],
  // Multiball
  "three-sum": ["lists", "sets", "big-o"],
  "container-with-most-water": ["lists", "loops", "big-o"],
  "number-of-islands": ["grids", "recursion", "queues"],
  "coin-change": ["lists", "recursion", "big-o"],
  "longest-increasing-subsequence": ["lists", "loops", "big-o"],
  "daily-temperatures": ["lists", "loops", "big-o"],
  // Wizard Mode
  "trapping-rain-water": ["lists", "loops", "big-o"],
  "edit-distance": ["strings", "grids", "recursion"],
  "sliding-window-maximum": ["lists", "queues", "big-o"],
  "minimum-window-substring": ["strings", "dicts", "big-o"],
  "word-break": ["strings", "sets", "recursion"],
  "n-queens": ["grids", "sets", "recursion"],
};

/** The ids of the pages to read before a level. Main-table levels are listed above; the rest carry their own. */
export const prepIds = (level: Level): PrimerId[] => level.prep ?? PREP[level.id] ?? [];

/** The pages to read before a level, in order. */
export function prepFor(level: Level): Primer[] {
  return prepIds(level)
    .map(getPrimer)
    .filter((primer): primer is Primer => primer !== undefined);
}

/**
 * The page that teaches a level's own pattern, when it is not already in the
 * reading list. It stays shut until the Pattern Lamp is lit or the level is cleared.
 */
export function techniquePageFor(level: Level): Primer | undefined {
  const primer = primerForPattern(level.pattern);
  return primer && !prepIds(level).includes(primer.id) ? primer : undefined;
}
