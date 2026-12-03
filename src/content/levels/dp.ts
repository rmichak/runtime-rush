import type { Level } from "../types";
import type { Tone } from "@/lib/viz";
import { Film, cells, chars, dict, grid, text, tone, span } from "@/lib/viz";

/** A table cell that is not filled in yet. */
const BLANK = "·";

/** "a", "a and b", "a, b and c". */
const listOf = (items: (string | number)[]): string =>
  items.length <= 1 ? String(items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);

/** "1 way", "3 ways". */
const waysWord = (count: number): string => (count === 1 ? "1 way" : `${count} ways`);

/** 4660046610375530309 as "4,660,046,610,375,530,309". */
const withCommas = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/** Every list of 1-step and 2-step moves that lands exactly on step n, found by trying them all. */
function stairWays(n: number): number[][] {
  const out: number[][] = [];
  const walk = (at: number, moves: number[]) => {
    if (at === n) {
      out.push(moves);
      return;
    }
    for (const move of [1, 2]) if (at + move <= n) walk(at + move, [...moves, move]);
  };
  walk(0, []);
  return out;
}

/** The steps a list of moves lands on, starting from the floor. */
const landings = (moves: number[]): number[] => {
  let at = 0;
  return moves.map((move) => (at += move));
};

/** Ways up n steps, exactly, as a digit string. BigInt because the count passes 2 ** 53. */
function stairCount(n: number): string {
  let below = BigInt(1);
  let here = BigInt(1);
  for (let k = 2; k <= n; k++) [below, here] = [here, below + here];
  return here.toString();
}

/** Every set of chest positions with no two side by side, found by trying them all. */
function allowedPlans(n: number): number[][] {
  const plans: number[][] = [];
  for (let mask = 0; mask < 1 << n; mask++) {
    if (mask & (mask >> 1)) continue;
    plans.push(span(0, n - 1).filter((i) => (mask >> i) & 1));
  }
  return plans;
}

/** best[k] = the most coins from chests 0..k when no two opened chests touch. */
function bestLoot(values: number[]): number[] {
  const best: number[] = [];
  values.forEach((v, k) => {
    const leave = k > 0 ? best[k - 1] : 0;
    const open = v + (k > 1 ? best[k - 2] : 0);
    best.push(Math.max(leave, open));
  });
  return best;
}

/** Walks the best row backwards to find which chests were opened. */
function openedChests(best: number[]): number[] {
  const picked: number[] = [];
  let k = best.length - 1;
  while (k >= 0) {
    const before = k > 0 ? best[k - 1] : 0;
    if (best[k] !== before) {
      picked.unshift(k);
      k -= 2;
    } else {
      k -= 1;
    }
  }
  return picked;
}

type Spot = [number, number];

/** Tone the given [row, col] cells of a grid. */
const spotTones = (spots: Spot[], t: Tone): Record<string, Tone> => Object.fromEntries(spots.map(([r, c]) => [`${r},${c}`, t]));

/** Every right-or-down route from the top-left cell to the bottom-right cell through open cells, found by trying them all. */
function gridRoutes(g: number[][]): Spot[][] {
  const rows = g.length;
  const cols = g[0].length;
  const out: Spot[][] = [];
  const walk = (r: number, c: number, path: Spot[]) => {
    if (r >= rows || c >= cols || g[r][c] === 1) return;
    const here: Spot[] = [...path, [r, c]];
    if (r === rows - 1 && c === cols - 1) {
      out.push(here);
      return;
    }
    walk(r, c + 1, here);
    walk(r + 1, c, here);
  };
  walk(0, 0, []);
  return out;
}

/** "right", "down", ... for each move of a route. */
const routeMoves = (route: Spot[]): string[] => route.slice(1).map(([r], i) => (r > route[i][0] ? "down" : "right"));

/** The grid with each cell of the route numbered in the order it is visited, # on walls, a dot elsewhere. */
const routeDrawing = (g: number[][], route: Spot[]): (string | number)[][] =>
  g.map((line, r) =>
    line.map((v, c) => {
      const at = route.findIndex(([rr, cc]) => rr === r && cc === c);
      return at >= 0 ? at + 1 : v === 1 ? "#" : BLANK;
    }),
  );

/** Where `word` sits in order inside `s`, taking the earliest letter each time, or null if it does not fit. */
function placeIn(s: string, word: string): number[] | null {
  const at: number[] = [];
  let from = 0;
  for (const ch of word) {
    const i = s.indexOf(ch, from);
    if (i < 0) return null;
    at.push(i);
    from = i + 1;
  }
  return at;
}

/** Longest shared sequence, found by trying every sequence of letters from `a`. Only for short words. */
function longestSharedByTrying(a: string, b: string): number {
  let best = 0;
  for (let mask = 0; mask < 1 << a.length; mask++) {
    const word = [...a].filter((_, i) => (mask >> i) & 1).join("");
    if (word.length > best && placeIn(b, word)) best = word.length;
  }
  return best;
}

/** Every non-empty group of positions in a list of n items, found by trying them all. Only for short lists. */
function allGroups(n: number): number[][] {
  const out: number[][] = [];
  for (let mask = 1; mask < 1 << n; mask++) out.push(span(0, n - 1).filter((i) => (mask >> i) & 1));
  return out;
}

/** Every set of positions in `source` that spells `target`, found by trying them all. Only for short strings. */
function keepChoices(source: string, target: string): number[][] {
  const out: number[][] = [];
  const walk = (from: number, kept: number[]) => {
    if (kept.length === target.length) {
      out.push(kept);
      return;
    }
    for (let j = from; j < source.length; j++) if (source[j] === target[kept.length]) walk(j + 1, [...kept, j]);
  };
  walk(0, []);
  return out;
}

/** Side table: dynamic programming. */
export const dp: Level[] = [
  {
    id: "climbing-stairs",
    tier: 2,
    table: "dp",
    prep: ["recursion", "loops", "big-o"],
    title: "Ways Up the Stairs",
    blurb: "Count the different ways up a staircase, one or two steps at a time.",
    fn: "climb_stairs",
    starter: `def climb_stairs(n):
    # Return how many different ways there are to climb n steps, 1 or 2 at a time.
    pass
`,
    statement: `A staircase has \`n\` steps. You start on the floor below the first step and finish on the top step, step \`n\`. Each move climbs either **1** step or **2** steps.

Return the number of different ways to reach the top.

- Two ways are different if their lists of moves are different. Climbing 1 then 2 is not the same way as climbing 2 then 1.
- You must land exactly on the top step. From the step below the top, a 2-step move would go past it, so it is not allowed.
- \`n\` is always at least 1.

The counts grow fast. With 90 steps there are more than four billion billion ways, so counting them one at a time will not finish. Python whole numbers grow as large as needed, so the exact count always fits.`,
    examples: [
      { call: "climb_stairs(1)", result: "1", why: "A single 1-step move." },
      { call: "climb_stairs(3)", result: "3", why: "1 + 1 + 1, 1 + 2, and 2 + 1." },
      { call: "climb_stairs(4)", result: "5", why: "1 + 1 + 1 + 1, 1 + 1 + 2, 1 + 2 + 1, 2 + 1 + 1, and 2 + 2." },
    ],
    constraints: ["1 <= n <= 90", "The answer for n = 90 is a 19-digit number."],
    tests: [
      { args: [1], expected: 1, label: "one step" },
      { args: [3], expected: 3, label: "three steps" },
      { args: [4], expected: 5, label: "four steps" },
      { args: [2], expected: 2, label: "two steps: two singles or one double", hidden: true },
      { args: [10], expected: 89, label: "ten steps", hidden: true },
      { args: [35], expected: 14930352, label: "35 steps, millions of ways", hidden: true },
      { args: [45], expected: 1836311903, label: "45 steps, almost two billion ways", hidden: true },
      { args: [70], expected: 308061521170129, label: "70 steps", hidden: true },
      { args: [90], expectedPy: "4660046610375530309", label: "90 steps, the largest staircase", hidden: true },
    ],
    parSeconds: 360,
    pattern: "dp",
    hints: {
      nudge:
        "Think about the very last move onto the top step. It was either a 1 or a 2, and each of those leaves a smaller staircase that is the same question again.",
      blueprint: [
        "Every way to reach step k ends with one last move: a 1-step move from step k - 1 or a 2-step move from step k - 2. So the ways to reach step k are the ways to reach step k - 1 plus the ways to reach step k - 2.",
        "Start from what you know for certain: there is 1 way to be on the floor (make no moves) and 1 way to reach step 1.",
        "Work upward from step 2 to step n, adding the two counts below each step.",
        "Only the last two counts are ever needed, so two variables are enough instead of a whole list.",
        "Return the count for step n. A function that calls itself also works, as long as it stores each answer so that no step is worked out twice.",
      ],
    },
    debrief: {
      summary:
        "The ways to reach a step are the ways to reach the step below plus the ways to reach the step two below, because the last move was a 1 or a 2. A plain recursive version asks about the same small staircases billions of times. Working upward from the floor answers each step once, so 90 steps take 90 additions.",
      time: "O(n)",
      space: "O(1) with two variables, O(n) with a list or a cache",
      interviewTip:
        "Say the rule before you code: ways(n) = ways(n - 1) + ways(n - 2), with ways(1) = 1 and ways(2) = 2. Then explain why the plain recursive version is exponential and how remembering answers fixes it. A common follow-up allows 1, 2 or 3 steps at a time: the same idea adds a third term.",
    },
    demo: () => {
      const film = new Film();
      const n = 4;
      const steps = span(0, n);
      const label = "steps (0 is the floor)";
      const ways = stairWays(n);
      film.add(
        `A staircase with ${n} steps. You start on the floor, marked 0, and must finish exactly on step ${n}. Each move climbs 1 step or 2 steps.`,
        cells(steps, { label, pointers: { start: 0 }, tones: { [n]: "lit" } }),
      );
      ways.forEach((moves, k) => {
        const lands = landings(moves);
        film.add(
          `Way ${k + 1}: ${moves.map((m) => (m === 1 ? "1 step" : "2 steps")).join(", then ")}. It lands on step${lands.length > 1 ? "s" : ""} ${listOf(lands)}.`,
          cells(steps, { label, tones: tone([0, ...lands], "good") }),
          text("moves", moves.join(" + ")),
        );
      });
      const sameMoves = ways.filter((moves) => moves.length === 3).map((moves) => moves.join(" + "));
      film.add(
        `${listOf(sameMoves)} hold the same moves in a different order. Each order counts as its own way.`,
        cells(steps, { label }),
        text("same moves, different order", sameMoves.join(", ")),
      );
      film.add(
        `There are no other ways, so climb_stairs(${n}) returns ${ways.length}.`,
        cells(steps, { label, tones: { [n]: "good" } }),
        text("answer", ways.length, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const n = 6;
      const ways: (number | string)[] = Array(n + 1).fill(BLANK);
      const label = "ways to reach each step (0 is the floor)";
      const row = (tones: Record<number, Tone> = {}) => cells(ways, { label, index: true, tones });
      film.add(
        `Make a row with one box for each step, from the floor (0) up to step ${n}. Each box will hold the number of ways to reach that step.`,
        row(),
      );
      ways[0] = 1;
      film.add("Box 0: there is exactly one way to be on the floor, which is to make no moves at all.", row({ 0: "lit" }));
      ways[1] = 1;
      film.add("Box 1: the only way to reach step 1 is a single 1-step move from the floor. That is 1 way.", row({ 0: "cool", 1: "lit" }));
      for (let k = 2; k <= n; k++) {
        const fromOne = ways[k - 1] as number;
        const fromTwo = ways[k - 2] as number;
        ways[k] = fromOne + fromTwo;
        film.add(
          k === 2
            ? `Every way into step 2 has a last move: 1 step up from step 1 (${waysWord(fromOne)}) or 2 steps up from the floor (${waysWord(fromTwo)}). Add them: ${fromOne + fromTwo}.`
            : `Step ${k}: the last move came from step ${k - 1} (${waysWord(fromOne)}) or from step ${k - 2} (${waysWord(fromTwo)}). Add them: ${fromOne + fromTwo}.`,
          row({ [k - 2]: "cool", [k - 1]: "cool", [k]: "lit" }),
        );
      }
      film.add(`Box ${n} holds ${ways[n]}. That is the answer for ${n} steps.`, row({ [n]: "good" }), text("answer", ways[n], "good"));
      film.add(
        "Each box used only the two boxes below it, and each was worked out once. For 90 steps that is about 90 additions, even though the ways themselves are far too many to list.",
        row(tone(span(0, n), "dim")),
        text("ways up 90 steps", withCommas(stairCount(90))),
      );
      return film.frames;
    },
  },

  {
    id: "house-robber",
    tier: 3,
    table: "dp",
    prep: ["lists", "recursion", "big-o"],
    title: "Chests in a Row",
    blurb: "Open chests along a corridor for the most coins, but never two side by side.",
    fn: "max_loot",
    starter: `def max_loot(values):
    # Return the most coins you can collect without opening two neighboring chests.
    pass
`,
    statement: `A row of treasure chests lines a corridor in a game. \`values[i]\` is the number of coins in chest \`i\`. When you open a chest, the chests directly beside it lock for good, so you can never open two chests that sit next to each other.

Return the largest number of coins you can collect.

- You may open any set of chests, as long as no two of them are neighbors in the row. The order you open them in does not matter.
- Opening no chests at all is allowed and collects \`0\`. An empty row also gives \`0\`.
- A chest can hold \`0\` coins.

Rows in the hidden tests are up to 500 chests long. Trying every allowed set of chests runs out of time long before that.`,
    examples: [
      { call: "max_loot([5, 1, 2, 9, 3, 6])", result: "20", why: "Open chests 0, 3 and 5: 5 + 9 + 6." },
      { call: "max_loot([4, 10, 4])", result: "10", why: "Chest 1 alone beats 4 + 4." },
      { call: "max_loot([3, 3, 3, 3])", result: "6", why: "Any two chests that do not touch." },
    ],
    constraints: ["0 <= len(values) <= 500", "0 <= values[i] <= 10,000"],
    tests: [
      { args: [[5, 1, 2, 9, 3, 6]], expected: 20, label: "the best plan skips two chests in a row" },
      { args: [[4, 10, 4]], expected: 10, label: "one big chest beats its two neighbors" },
      { args: [[3, 3, 3, 3]], expected: 6, label: "four equal chests" },
      { args: [[]], expected: 0, label: "no chests at all", hidden: true },
      { args: [[7]], expected: 7, label: "a single chest", hidden: true },
      { args: [[2, 8]], expected: 8, label: "two neighbors: only one can open", hidden: true },
      { args: [[0, 0, 0]], expected: 0, label: "every chest is empty", hidden: true },
      { args: [[6, 1, 1, 6]], expected: 12, label: "the two ends, with a gap of two", hidden: true },
      {
        argsPy: "([(i * 7) % 11 + (i % 3) for i in range(45)],)",
        expected: 153,
        label: "45 chests: far too many plans to try one by one",
        hidden: true,
      },
      {
        argsPy: "([(i * 37 + 11) % 101 * 10 for i in range(500)],)",
        expected: 150410,
        label: "500 chests, the longest row",
        hidden: true,
      },
    ],
    parSeconds: 600,
    pattern: "dp",
    hints: {
      nudge:
        "Look at the last chest in the row. Either you open it or you leave it shut, and each choice leaves a shorter row whose best answer you would want to reuse.",
      blueprint: [
        "Walk along the row from left to right, keeping the most coins you can collect from the chests seen so far.",
        "At each chest there are two options. Leave it shut, and the best stays what it was one chest back. Open it, and add its coins to the best from two chests back, since the chest right before it has to stay shut.",
        "The best up to this chest is the larger of those two options.",
        "Start with 0 for an empty row. Only the last two best values are ever needed, so two variables are enough.",
        "After the last chest, the best value is the answer.",
      ],
    },
    debrief: {
      summary:
        "The best total for the first k chests depends on only two earlier answers: the best for k - 1 chests, when this chest stays shut, and the best for k - 2 chests plus this chest, when it opens. The number of allowed plans grows exponentially with the row, but each of those smaller answers is worked out once, so one pass is enough.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "Define the sub-answer in words first: best(k) is the most coins from the first k chests. The rule best(k) = max(best(k - 1), best(k - 2) + values[k - 1]) follows from that sentence. Mention that taking every other chest is a trap, and have a counterexample ready, such as [5, 1, 2, 9], where the answer 14 skips two chests in the middle.",
    },
    demo: () => {
      const film = new Film();
      const values = [5, 1, 2, 9, 3, 6];
      const label = "coins in each chest";
      const row = (tones: Record<number, Tone> = {}) => cells(values, { label, index: true, tones });
      const coinsOf = (picks: number[]) => sum(picks.map((i) => values[i]));
      const sumText = (picks: number[]) => `${picks.map((i) => values[i]).join(" + ")} = ${coinsOf(picks)}`;
      const plans = allowedPlans(values.length);
      const best = plans.reduce((a, b) => (coinsOf(b) > coinsOf(a) ? b : a));
      const evens = span(0, values.length - 1).filter((i) => i % 2 === 0);
      const odds = span(0, values.length - 1).filter((i) => i % 2 === 1);

      film.add(
        "A row of chests and the coins inside each. Opening a chest locks the chests on both sides of it, so two opened chests can never be neighbors.",
        row(),
      );
      film.add(
        `Chests 3 and 4 hold ${values[3]} and ${values[4]}, but they sit side by side. No plan can open both.`,
        row({ 3: "hot", 4: "hot" }),
      );
      film.add(`One allowed plan: every other chest, starting from the left. ${sumText(evens)} coins.`, row(tone(evens, "good")), text("coins", coinsOf(evens)));
      film.add(`Every other chest, starting from the second: ${sumText(odds)} coins. Better.`, row(tone(odds, "good")), text("coins", coinsOf(odds)));
      film.add(
        `A plan does not have to alternate. Opening chests ${listOf(best)} leaves a gap of two in the middle and collects ${sumText(best)}.`,
        row(tone(best, "good")),
        text("coins", coinsOf(best), "good"),
      );
      film.add(
        `These ${values.length} chests allow ${plans.length} different plans, counting the plan that opens nothing. None collects more than ${coinsOf(best)}, so the answer is ${coinsOf(best)}.`,
        row(tone(best, "good")),
        text("answer", coinsOf(best), "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const values = [5, 1, 2, 9, 3, 6];
      const best = bestLoot(values);
      const shown: (number | string)[] = values.map(() => BLANK);
      const coins = (tones: Record<number, Tone> = {}) => cells(values, { label: "coins in each chest", index: true, tones });
      const row = (tones: Record<number, Tone> = {}) => cells(shown, { label: "most coins from chest 0 up to here", index: true, tones });

      film.add(
        "Under the chests, make a second row. Box k will hold the most coins you can collect from chests 0 through k without opening two neighbors.",
        coins(),
        row(),
      );
      shown[0] = best[0];
      film.add(`Box 0: with only chest 0 in play, open it. ${best[0]} coins.`, coins({ 0: "lit" }), row({ 0: "lit" }));
      shown[1] = best[1];
      film.add(
        `Box 1: chest 1 holds ${values[1]}. Leave it shut and keep ${best[0]} from box 0, or open it, which locks chest 0, for ${values[1]}. Keep the larger: ${best[1]}.`,
        coins({ 1: "lit" }),
        row({ 0: "cool", 1: "lit" }),
      );
      for (let k = 2; k < values.length; k++) {
        const leave = best[k - 1];
        const open = values[k] + best[k - 2];
        shown[k] = best[k];
        film.add(
          `Box ${k}: chest ${k} holds ${values[k]}. Leave it shut: ${leave}, from box ${k - 1}. Open it: ${values[k]} plus box ${k - 2}, which stops before the locked neighbor, makes ${open}. Keep ${best[k]}.`,
          coins({ [k]: "lit" }),
          row({ [k - 2]: "cool", [k - 1]: "cool", [k]: "lit" }),
        );
      }
      const last = values.length - 1;
      film.add(`The last box covers the whole row. The most coins are ${best[last]}.`, coins(), row({ [last]: "good" }), text("answer", best[last], "good"));
      const picked = openedChests(best);
      film.add(
        `To see which chests, walk back from the end. Where a box beats the box before it, that chest was opened, so jump back two. That gives chests ${listOf(picked)}.`,
        coins(tone(picked, "good")),
        row(tone(picked, "good")),
      );
      film.add(
        "Each box needed only the two boxes before it, so one pass fills the row. Two variables holding the last two boxes can stand in for the whole row.",
        coins(),
        row({ [last - 1]: "cool", [last]: "cool" }),
      );
      return film.frames;
    },
  },

  {
    id: "grid-paths",
    tier: 3,
    table: "dp",
    prep: ["grids", "recursion", "big-o"],
    title: "Routes Through a Grid",
    blurb: "Count the routes from one corner of a grid to the other, moving only right or down.",
    fn: "count_paths",
    starter: `def count_paths(grid):
    # Return how many right-or-down routes go from the top-left cell to the bottom-right cell.
    pass
`,
    statement: `\`grid\` is a rectangle of cells, given as a list of rows. A \`0\` is an open cell and a \`1\` is a wall. You start in the top-left cell and want to reach the bottom-right cell. Each move goes one cell **right** or one cell **down**, and every cell on the route, including the first and the last, must be open.

Return the number of different routes.

- Two routes are different if they pass through a different list of cells.
- If the start cell or the end cell is a wall, the answer is \`0\`.
- A grid with one open cell has exactly 1 route: you are already at the end.

The biggest hidden grid is 100 by 100. Its routes number in the dozens of digits, far too many to follow one at a time. Python whole numbers grow as large as needed, so return the exact count.`,
    examples: [
      { call: "count_paths([[0, 0, 0], [0, 0, 0], [0, 0, 0]])", result: "6", why: "Every route makes 2 moves right and 2 moves down, in some order." },
      { call: "count_paths([[0, 0, 0], [0, 1, 0], [0, 0, 0]])", result: "2", why: "Only the route along the top and the route down the left side miss the wall." },
      { call: "count_paths([[1, 0], [0, 0]])", result: "0", why: "The start is a wall." },
    ],
    constraints: [
      "1 <= number of rows <= 100, and the same for columns",
      "Every row has the same length.",
      "Each cell is 0 (open) or 1 (wall).",
    ],
    tests: [
      { args: [[[0, 0, 0], [0, 0, 0], [0, 0, 0]]], expected: 6, label: "an open 3 by 3 grid" },
      { args: [[[0, 0, 0], [0, 1, 0], [0, 0, 0]]], expected: 2, label: "a wall in the middle" },
      { args: [[[0, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 0]]], expected: 4, label: "a wall near the start" },
      { args: [[[0]]], expected: 1, label: "a single open cell", hidden: true },
      { args: [[[1, 0], [0, 0]]], expected: 0, label: "the start is a wall", hidden: true },
      { args: [[[0, 0], [0, 1]]], expected: 0, label: "the end is a wall", hidden: true },
      { args: [[[0, 0, 1, 0]]], expected: 0, label: "one row, cut by a wall", hidden: true },
      { argsPy: "([[0] * 16 for _ in range(16)],)", expected: 155117520, label: "an open 16 by 16 grid, over 155 million routes", hidden: true },
      {
        argsPy: "([[1 if (r, c) in ((58, 59), (59, 58)) else 0 for c in range(60)] for r in range(60)],)",
        expected: 0,
        label: "a 60 by 60 grid whose end is walled in",
        hidden: true,
      },
      {
        argsPy: "([[1 if (r * 7 + c * 11) % 23 == 5 else 0 for c in range(100)] for r in range(100)],)",
        expectedPy: "550756738745357589249137199199675463071597210048696096",
        label: "100 by 100 with walls scattered through it",
        hidden: true,
      },
    ],
    parSeconds: 660,
    pattern: "dp",
    hints: {
      nudge: "Pick any open cell and ask how a route could have stepped into it. There are only two doors in, and the routes through each door have already been counted somewhere.",
      blueprint: [
        "Make a table the same shape as the grid. Each entry will hold the number of routes from the start to that cell.",
        "If the start is a wall, the answer is 0. Otherwise the start's entry is 1.",
        "Fill the table row by row, left to right. A wall's entry is 0, because no route may stand on it.",
        "An open cell's entry is the entry above it plus the entry to its left, counting anything outside the grid as 0.",
        "Return the entry for the bottom-right cell.",
      ],
    },
    debrief: {
      summary:
        "Every route into a cell arrives from directly above or directly to the left, so the cell's count is the sum of those two counts. Filling cells in reading order means both are ready when they are needed, and each cell is worked out once. Following routes one by one is hopeless: an open 16 by 16 grid already has more than 155 million of them.",
      time: "O(rows * cols)",
      space: "O(rows * cols), or O(cols) if you keep only one row",
      interviewTip:
        "Deal with a walled start or end before anything else. If the interviewer mentions an open grid, say that its answer has a formula, a binomial coefficient, and then explain that walls break the formula but not the table. Also ask how big the counts can get: Python grows its integers, but fixed-size integers in other languages overflow on large grids.",
    },
    demo: () => {
      const film = new Film();
      const open = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ];
      const end = `${open.length - 1},${open[0].length - 1}`;
      const label = "the cells each route visits, in order";
      film.add(
        "The grid as your function gets it: 0 is an open cell, 1 is a wall. Start in the top-left cell, finish in the bottom-right cell, and move only right or down.",
        grid(open, { label: "grid", tones: { "0,0": "lit", [end]: "lit" } }),
      );
      const routes = gridRoutes(open);
      routes.forEach((route, k) => {
        film.add(`Route ${k + 1}: ${routeMoves(route).join(", ")}.`, grid(routeDrawing(open, route), { label, tones: spotTones(route, "good") }));
      });
      film.add(
        `That is every route: ${routes.length}. Each one makes 2 moves right and 2 moves down, in a different order.`,
        grid(open, { label: "grid", tones: { "0,0": "good", [end]: "good" } }),
        text("answer", routes.length, "good"),
      );
      const walled = [
        [0, 0, 0],
        [0, 1, 0],
        [0, 0, 0],
      ];
      const left = gridRoutes(walled);
      film.add(
        `Put a wall in the middle and every route through it is gone. Only ${left.length} are left: along the top then down the right side, or down the left side then along the bottom.`,
        ...left.map((route, k) => grid(routeDrawing(walled, route), { label: `route ${k + 1}`, tones: { ...spotTones(route, "good"), "1,1": "hot" } })),
        text("answer", left.length, "good"),
      );
      film.add(
        "If the start cell or the end cell is a wall, no route can begin or finish. The answer is 0.",
        grid(
          [
            [1, 0, 0],
            [0, 0, 0],
            [0, 0, 0],
          ],
          { label: "grid", tones: { "0,0": "hot" } },
        ),
        text("answer", 0, "hot"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const walls = [
        [0, 0, 0, 0],
        [0, 1, 0, 0],
        [0, 0, 0, 0],
      ];
      const rows = walls.length;
      const cols = walls[0].length;
      const table: (string | number)[][] = walls.map((line) => line.map((v) => (v === 1 ? "#" : BLANK)));
      const at = (r: number, c: number) => table[r][c] as number;
      // Walls stay faded once they are filled in, so they still read as walls.
      const view = (tones: Record<string, Tone> = {}) => {
        const faded: Record<string, Tone> = {};
        walls.forEach((line, r) => line.forEach((v, c) => v === 1 && table[r][c] === 0 && (faded[`${r},${c}`] = "dim")));
        return grid(table, { label: "routes from the start to each cell (# marks a wall)", rowLabels: span(0, rows - 1), colLabels: span(0, cols - 1), tones: { ...faded, ...tones } });
      };

      film.add(
        "Make a table the same shape as the grid. Each cell will hold the number of routes from the start to that cell. Fill it in reading order.",
        view(),
      );
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const here = `${r},${c}`;
          if (walls[r][c] === 1) {
            table[r][c] = 0;
            film.add(`Row ${r}, column ${c} is a wall. No route may stand on it, so it holds 0 and adds nothing to the cells after it.`, view({ [here]: "lit" }));
            continue;
          }
          if (r === 0 && c === 0) {
            table[r][c] = 1;
            film.add("The start: exactly one route reaches it, the route that has not moved yet. Write 1.", view({ [here]: "lit" }));
            continue;
          }
          const up = r > 0 ? at(r - 1, c) : null;
          const side = c > 0 ? at(r, c - 1) : null;
          const total = (up ?? 0) + (side ?? 0);
          table[r][c] = total;
          const tones: Record<string, Tone> = { [here]: "lit" };
          if (up !== null) tones[`${r - 1},${c}`] = "cool";
          if (side !== null) tones[`${r},${c - 1}`] = "cool";
          film.add(
            up === null
              ? `Row 0, column ${c}: nothing is above, so every route here came from the left. ${total}.`
              : side === null
                ? `Row ${r}, column 0: nothing is to the left, so every route here came from above. ${total}.`
                : `Row ${r}, column ${c}: routes arrive from above (${up}${walls[r - 1][c] === 1 ? ", a wall" : ""}) or from the left (${side}${walls[r][c - 1] === 1 ? ", a wall" : ""}). Add them: ${total}.`,
            view(tones),
          );
        }
      }
      const answer = at(rows - 1, cols - 1);
      film.add(`The bottom-right cell holds ${answer}. That is the number of routes.`, view({ [`${rows - 1},${cols - 1}`]: "good" }), text("answer", answer, "good"));
      film.add(
        `Each cell was filled once, from two cells already done: ${rows * cols} cells here. A 100 by 100 grid is 10,000 cells, quick to fill, even though its routes are far too many to follow one by one.`,
        view({ [`${rows - 1},${cols - 1}`]: "good" }),
        text("answer", answer, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "longest-common-subsequence",
    tier: 4,
    table: "dp",
    prep: ["strings", "grids", "recursion"],
    title: "Longest Common Subsequence",
    blurb: "Find the longest sequence of letters that appears, in order, in both strings.",
    fn: "lcs_length",
    starter: `def lcs_length(a, b):
    # Return the length of the longest sequence of letters found in order in both a and b.
    pass
`,
    statement: `You get two strings, \`a\` and \`b\`. A **subsequence** of a string is what is left after deleting some of its characters, possibly none, without changing the order of the rest. For example, \`"rig"\` is a subsequence of \`"bright"\`, but \`"gir"\` is not.

Return the length of the longest string that is a subsequence of both \`a\` and \`b\`. Its letters must appear in the same order in both strings, but they do not have to sit next to each other in either one.

- Return only the length, as an integer, not the letters themselves.
- If the strings have no letter in common, or either one is empty, the answer is \`0\`.
- Repeated letters count separately: \`lcs_length("aaaa", "aa")\` is \`2\`.

The big hidden test uses two strings of 600 characters each.`,
    examples: [
      { call: `lcs_length("drawing", "warning")`, result: "4", why: `"ring", "wing" and "aing" each appear in order in both strings.` },
      { call: `lcs_length("bake", "beak")`, result: "3", why: `"bak". The e comes last in "bake" but second in "beak", so it cannot join them.` },
      { call: `lcs_length("abc", "xyz")`, result: "0" },
    ],
    constraints: [
      "0 <= len(a) <= 600, and the same for b",
      "a and b contain lowercase English letters only.",
      "With 600 characters in each string, a function that calls itself can end up more than 1,000 calls deep, which is past Python's limit.",
    ],
    tests: [
      { args: ["drawing", "warning"], expected: 4, label: "several shared sequences tie" },
      { args: ["bake", "beak"], expected: 3, label: "one letter is out of order" },
      { args: ["abc", "xyz"], expected: 0, label: "no letters in common" },
      { args: ["", "abc"], expected: 0, label: "one string is empty", hidden: true },
      { args: ["pencil", "pencil"], expected: 6, label: "identical strings", hidden: true },
      { args: ["rig", "bright"], expected: 3, label: "one string hidden inside the other", hidden: true },
      { args: ["abcd", "dcba"], expected: 1, label: "one string is the other reversed", hidden: true },
      { args: ["aaaa", "aa"], expected: 2, label: "repeated letters", hidden: true },
      {
        argsPy:
          "(''.join('acgt'[(i * i * 7 + i * 3) % 13 % 4] for i in range(200)), ''.join('acgt'[(i * 5 + i * i // 3) % 11 % 4] for i in range(200)))",
        expected: 116,
        label: "two strings of 200 letters",
        hidden: true,
      },
      {
        argsPy:
          "(''.join('abcdef'[(i * i + 5 * i) % 17 % 6] for i in range(600)), ''.join('abcdef'[(i * 3 + i * i // 7) % 19 % 6] for i in range(600)))",
        expected: 329,
        label: "two strings of 600 letters",
        hidden: true,
      },
    ],
    parSeconds: 900,
    pattern: "dp",
    hints: {
      nudge:
        "Compare the last letter of each string. If they match, that letter can end the shared sequence. If not, at least one of those two letters goes unused. Either way you are left with the same question on shorter strings.",
      blueprint: [
        "Make a table with one row for each start of a, beginning with the empty start, and one column for each start of b. A cell holds the answer for that start of a and that start of b.",
        "The first row and the first column are all 0: an empty string shares nothing.",
        "Fill the rest row by row. If the newest letters of the two starts are the same, take the cell diagonally up and to the left and add 1.",
        "If they differ, take the larger of the cell above and the cell to the left. That drops the newest letter of one string or the other.",
        "Return the bottom-right cell. Use loops for this rather than a function that calls itself: two 600-letter strings would make it go too deep.",
      ],
    },
    debrief: {
      summary:
        "Each cell answers the question for two starts of the strings, using only cells already filled. When the newest letters match, they can end the shared sequence together. When they differ, one of them can be dropped without losing anything. Plain recursion asks about the same pairs of starts exponentially often; the table asks about each pair once, and filling it with loops avoids the depth limit that a 600 by 600 recursion runs into.",
      time: "O(m * n) for strings of length m and n",
      space: "O(m * n), or O(n) if you keep only two rows",
      interviewTip:
        "Say what one cell means in a full sentence before you write code. If you are asked for the shared letters too, walk back from the bottom-right cell: step diagonally on a match, otherwise step toward the larger neighbor. Then point out that each row only reads the row above, so two rows of memory are enough.",
    },
    demo: () => {
      const film = new Film();
      const a = "drawing";
      const b = "warning";
      const both = (shared: string, t: Tone) => {
        const inA = placeIn(a, shared) ?? [];
        const inB = placeIn(b, shared) ?? [];
        return [chars(a, { label: "a", index: true, tones: tone(inA, t) }), chars(b, { label: "b", index: true, tones: tone(inB, t) })];
      };
      film.add(
        "Two strings. Find the longest sequence of letters that appears in both, in the same order. Letters in between may be skipped.",
        chars(a, { label: "a", index: true }),
        chars(b, { label: "b", index: true }),
      );
      for (const shared of ["ring", "wing"]) {
        const inA = placeIn(a, shared) ?? [];
        const inB = placeIn(b, shared) ?? [];
        film.add(
          `"${shared}" is shared. In "${a}" it uses positions ${listOf(inA)}. In "${b}" it uses ${listOf(inB)}. The gaps do not matter.`,
          ...both(shared, "good"),
          text("shared", `${shared}, ${shared.length} letters`, "good"),
        );
      }
      const tooLong = "rwing";
      const inA = placeIn(a, tooLong) ?? [];
      const r = b.indexOf("r");
      const w = b.indexOf("w");
      film.add(
        `"${tooLong}" would be longer, and it fits in "${a}". But in "${b}" the w comes before the r. The order has to hold in both strings, so it does not count.`,
        chars(a, { label: "a", index: true, tones: tone(inA, "good") }),
        chars(b, { label: "b", index: true, tones: { [r]: "hot", [w]: "hot" } }),
        text("shared", placeIn(b, tooLong) ? "yes" : "no", "hot"),
      );
      const answer = longestSharedByTrying(a, b);
      film.add(
        `No shared sequence has ${answer + 1} letters, so lcs_length returns ${answer}. Only the length comes back, not the letters.`,
        ...both("ring", "good"),
        text("answer", answer, "good"),
      );
      film.add(
        "When the strings share no letters at all, the answer is 0. The same goes when either string is empty.",
        chars("abc", { label: "a", tones: tone([0, 1, 2], "dim") }),
        chars("xyz", { label: "b", tones: tone([0, 1, 2], "dim") }),
        text("answer", longestSharedByTrying("abc", "xyz")),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const a = "bake";
      const b = "beak";
      const table: (string | number)[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(BLANK));
      const at = (i: number, j: number) => table[i][j] as number;
      const view = (tones: Record<string, Tone> = {}) =>
        grid(table, {
          label: `longest shared length: start of "${a}" (rows), start of "${b}" (columns)`,
          rowLabels: ['""', ...a],
          colLabels: ['""', ...b],
          tones,
        });

      film.add(
        `Each cell answers the question for the start of each string. The cell in row ${a[2]}, column ${b[1]} will hold the answer for "${a.slice(0, 3)}" and "${b.slice(0, 2)}".`,
        view({ "3,2": "lit" }),
      );
      const edges: Record<string, Tone> = {};
      for (let j = 0; j <= b.length; j++) {
        table[0][j] = 0;
        edges[`0,${j}`] = "lit";
      }
      for (let i = 0; i <= a.length; i++) {
        table[i][0] = 0;
        edges[`${i},0`] = "lit";
      }
      film.add("First row and first column: an empty string shares nothing with anything. They are all 0.", view(edges));
      for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
          const ca = a[i - 1];
          const cb = b[j - 1];
          const pair = `"${a.slice(0, i)}" and "${b.slice(0, j)}"`;
          if (ca === cb) {
            const diag = at(i - 1, j - 1);
            table[i][j] = diag + 1;
            film.add(
              `${pair} both end in ${ca}. That letter can end the shared sequence: the diagonal cell, ${diag}, plus 1 makes ${diag + 1}.`,
              view({ [`${i - 1},${j - 1}`]: "cool", [`${i},${j}`]: "lit" }),
            );
          } else {
            const up = at(i - 1, j);
            const side = at(i, j - 1);
            table[i][j] = Math.max(up, side);
            film.add(
              `${pair} end in ${ca} and ${cb}, which differ, so one of them goes unused. Take the larger of above (${up}) and left (${side}): ${Math.max(up, side)}.`,
              view({ [`${i - 1},${j}`]: "cool", [`${i},${j - 1}`]: "cool", [`${i},${j}`]: "lit" }),
            );
          }
        }
      }
      // Walk back from the corner to recover one shared sequence.
      const path: Record<string, Tone> = {};
      const letters: string[] = [];
      let i = a.length;
      let j = b.length;
      while (i > 0 && j > 0) {
        if (a[i - 1] === b[j - 1]) {
          path[`${i},${j}`] = "good";
          letters.unshift(a[i - 1]);
          i--;
          j--;
        } else if (at(i - 1, j) >= at(i, j - 1)) {
          i--;
        } else {
          j--;
        }
      }
      const answer = at(a.length, b.length);
      film.add(
        `The bottom-right cell covers both whole words: ${answer}. Walking back from it, stepping diagonally on each match, picks out the shared letters "${letters.join("")}".`,
        view({ ...path, [`${a.length},${b.length}`]: "good" }),
        text("answer", answer, "good"),
      );
      film.add(
        "Each cell was filled once from cells already done. Two 600-letter strings make 360,000 cells, quick for two loops. A function calling itself for the same job could stack up 1,200 calls, past Python's limit.",
        view({ [`${a.length},${b.length}`]: "good" }),
        text("answer", answer, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "equal-split",
    tier: 4,
    table: "dp",
    prep: ["lists", "recursion", "big-o"],
    title: "Equal Split",
    blurb: "Can a list of numbers be shared out into two groups with the same total?",
    fn: "can_split",
    starter: `def can_split(nums):
    # Return True if nums can be divided into two groups with equal totals, otherwise False.
    pass
`,
    statement: `You get a list of positive whole numbers, \`nums\`. Decide whether they can be divided into two groups whose totals are equal. Every number goes into exactly one of the two groups, and the order of the list does not matter.

Return \`True\` if such a split exists and \`False\` if it does not.

- Equal values are separate items. \`[5, 5]\` splits into \`[5]\` and \`[5]\`.
- A list with one number cannot be split: the other group would be empty, with a total of 0.
- Return a real boolean, \`True\` or \`False\`.

The longest hidden list has 100 numbers. There are 2 to the power 100 ways to divide 100 numbers into two groups, so trying them all will not finish.`,
    examples: [
      { call: "can_split([3, 1, 4, 2, 2])", result: "True", why: "4 + 2 = 6 and 3 + 1 + 2 = 6." },
      { call: "can_split([2, 3, 7])", result: "False", why: "The total is 12, but no group adds up to 6." },
      { call: "can_split([1, 2, 4])", result: "False", why: "The total, 7, is odd, so it cannot be cut into two equal whole numbers." },
    ],
    constraints: ["1 <= len(nums) <= 100", "1 <= nums[i] <= 100"],
    tests: [
      { args: [[3, 1, 4, 2, 2]], expected: true, label: "a split exists" },
      { args: [[2, 3, 7]], expected: false, label: "even total, no split" },
      { args: [[1, 2, 4]], expected: false, label: "odd total" },
      { args: [[6]], expected: false, label: "a single number", hidden: true },
      { args: [[5, 5]], expected: true, label: "two equal numbers", hidden: true },
      { args: [[3, 3, 2, 2, 2]], expected: true, label: "the two largest numbers share a group", hidden: true },
      { args: [[2, 2, 3, 5]], expected: false, label: "another even total that cannot split", hidden: true },
      { argsPy: "([1] * 30 + [100] + [1] * 30,)", expected: false, label: "one number outweighs all the rest", hidden: true },
      { argsPy: "([51 if i % 2 == 0 or i == 47 else 1 for i in range(48)],)", expected: false, label: "48 numbers that never balance", hidden: true },
      { argsPy: "([(i * 37) % 90 + 1 for i in range(100)],)", expected: true, label: "100 numbers that do balance", hidden: true },
    ],
    parSeconds: 900,
    pattern: "dp",
    hints: {
      nudge:
        "The two groups must each total exactly half of the whole, so the question is really about one group. Which totals can the first few numbers make, and how does that list change when one more number arrives?",
      blueprint: [
        "Add up the list. If the total is odd, return False. Otherwise the target is half the total.",
        "Keep a row of True or False values, one for every total from 0 up to the target. Entry s says whether some group of the numbers seen so far adds up to exactly s. At the start only 0 is True: the empty group.",
        "For each number x, go through the totals from the target down to x. If the total s - x could already be made, mark s as possible too: that group plus x.",
        "Go from high to low. Going upward, a total you marked a moment ago using x could have x added a second time.",
        "Return True as soon as the target is marked. If every number has been used and it never is, return False.",
      ],
    },
    debrief: {
      summary:
        "Equal halves means one group adding up to exactly half the total, so the question becomes which totals some group can reach. The row of reachable totals has at most half the total plus one entries, and each number updates it once, so the work is the count of numbers times the target instead of 2 to the power of the count. That is fast here because the numbers are small whole numbers, so there are only so many different totals.",
      time: "O(n * t), where t is half the total",
      space: "O(t)",
      interviewTip:
        "Say the reduction first: two equal groups means one group summing to total / 2. Then point out that the running time depends on the size of the numbers, not only on how many there are, so this is quick only because the values are small. For a shorter version in Python, an integer used as a row of bits does the whole update for one number with one shift and one OR.",
    },
    demo: () => {
      const film = new Film();
      const nums = [3, 1, 4, 2, 2];
      const total = sum(nums);
      const half = total / 2;
      const row = (tones: Record<number, Tone> = {}) => cells(nums, { label: "nums", index: true, tones });
      const valuesOf = (group: number[]) => group.map((i) => nums[i]);
      const others = (group: number[]) => span(0, nums.length - 1).filter((i) => !group.includes(i));

      film.add("A list of numbers. Can every number go into one of two groups so that the two groups have the same total?", row());
      film.add(`The numbers add up to ${total}. Two equal groups would each need exactly half of that: ${half}.`, row(), text("total", total), text("each group needs", half));
      const tooBig = [0, 2];
      const tooBigTotal = sum(valuesOf(tooBig));
      film.add(
        `${listOf(valuesOf(tooBig))} in one group make ${tooBigTotal}. The rest make ${total - tooBigTotal}. Not equal, so that split fails.`,
        row({ ...tone(tooBig, "hot"), ...tone(others(tooBig), "cool") }),
        text("group totals", `${tooBigTotal} and ${total - tooBigTotal}`, "hot"),
      );
      const fits = allGroups(nums.length).find((group) => group.includes(2) && sum(valuesOf(group)) === half) ?? [];
      film.add(
        `${listOf(valuesOf(fits))} make ${half}, and the rest, ${valuesOf(others(fits)).join(" + ")}, make ${half} too. A split exists, so the answer is True.`,
        row({ ...tone(fits, "good"), ...tone(others(fits), "cool") }),
        text("group totals", `${half} and ${half}`, "good"),
        text("answer", "True", "good"),
      );
      const stuck = [2, 3, 7];
      const stuckHalf = sum(stuck) / 2;
      const groups = allGroups(stuck.length).map((group) => group.map((i) => stuck[i]));
      const hit = groups.some((group) => sum(group) === stuckHalf);
      film.add(
        `[${stuck.join(", ")}] also adds up to ${sum(stuck)}, so one group would need ${stuckHalf}. Here is every possible group with its total. ${hit ? "One" : "None"} makes ${stuckHalf}, so the answer is ${hit ? "True" : "False"}.`,
        cells(stuck, { label: "nums", index: true }),
        dict(
          groups.map((group) => [group.join(" + "), sum(group)]),
          { label: "group: its total" },
        ),
        text("answer", hit ? "True" : "False", hit ? "good" : "hot"),
      );
      const odd = [1, 2, 4];
      film.add(
        `[${odd.join(", ")}] adds up to ${sum(odd)}. An odd total can never be cut into two equal whole numbers, so the answer is False without trying anything.`,
        cells(odd, { label: "nums", index: true }),
        text("total", sum(odd), "hot"),
        text("answer", "False", "hot"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [3, 1, 4, 2, 2];
      const total = sum(nums);
      const half = total / 2;
      const can: string[] = span(0, half).map((s) => (s === 0 ? "yes" : "no"));
      const builtFrom: number[] = span(0, half).map(() => -1);
      const builtBy: number[] = span(0, half).map(() => -1);
      const numsRow = (at: number) =>
        cells(nums, { label: "nums", index: true, tones: { ...tone(span(0, at - 1), "dim"), ...(at >= 0 && at < nums.length ? { [at]: "lit" as Tone } : {}) } });
      const row = (tones: Record<number, Tone> = {}) => cells(can, { label: `can some group make this total? (0 to ${half})`, index: true, tones });

      film.add(
        `The total is ${total}, so one group must make exactly ${half}. Keep a box for every total from 0 to ${half}. Before any number is used, only 0 can be made: the empty group.`,
        numsRow(-1),
        row({ 0: "lit" }),
        text("target", half),
      );
      let found = false;
      for (let i = 0; i < nums.length && !found; i++) {
        const x = nums[i];
        const already = span(x, half).filter((s) => can[s - x] === "yes" && can[s] === "yes");
        film.add(
          i === 0
            ? `First number: ${x}. Any total that can be made can grow by ${x}. Check from ${half} down to ${x}. Going upward, a total made a moment ago with this ${x} could get ${x} added again.`
            : `Next number: ${x}. For each total from ${half} down to ${x}, ask whether that total minus ${x} can already be made.${already.length ? ` ${listOf(already)} ${already.length === 1 ? "is" : "are"} already yes and stay${already.length === 1 ? "s" : ""} that way.` : ""}`,
          numsRow(i),
          row(),
          text("target", half),
        );
        for (let s = half; s >= x; s--) {
          if (can[s - x] !== "yes" || can[s] === "yes") continue;
          can[s] = "yes";
          builtFrom[s] = s - x;
          builtBy[s] = i;
          found = s === half;
          film.add(
            found
              ? `${s - x} can be made, so ${s - x} + ${x} = ${s} can too. That is the target. Return True without looking at the rest.`
              : `${s - x} can be made, so ${s - x} + ${x} = ${s} can too.`,
            numsRow(i),
            row({ [s - x]: "cool", [s]: found ? "good" : "lit" }),
            text("target", half, found ? "good" : undefined),
          );
          if (found) break;
        }
      }
      const group: number[] = [];
      const totals: number[] = [];
      for (let s = half; s > 0; s = builtFrom[s]) {
        group.unshift(builtBy[s]);
        totals.push(s);
      }
      const rest = span(0, nums.length - 1).filter((i) => !group.includes(i));
      film.add(
        `To see the group, follow each total back to the one it was built from: ${group.map((i) => nums[i]).join(" + ")} = ${half}. The rest, ${rest.map((i) => nums[i]).join(" + ")}, make ${half} as well.`,
        cells(nums, { label: "nums", index: true, tones: { ...tone(group, "good"), ...tone(rest, "cool") } }),
        row(tone([0, ...totals], "good")),
        text("answer", "True", "good"),
      );
      film.add(
        "The row has one box per total up to half, and each number passes over it once. 100 numbers with a target in the low thousands is a few hundred thousand checks, where trying every split is 2 to the power 100.",
        numsRow(nums.length),
        row(),
        text("answer", "True", "good"),
      );
      return film.frames;
    },
  },

  {
    id: "distinct-subsequences",
    tier: 5,
    table: "dp",
    prep: ["strings", "grids", "recursion", "big-o"],
    title: "Ways to Spell It",
    blurb: "In how many ways can you delete letters from one string to leave another?",
    fn: "count_ways",
    starter: `def count_ways(source, target):
    # Return how many different sets of deletions turn source into exactly target.
    pass
`,
    statement: `You get two strings, \`source\` and \`target\`. You may delete any characters you like from \`source\`, zero or more, but you may not move or change the ones that are left. Count how many different choices of deletions leave exactly \`target\`.

Two choices are different if they keep a different set of positions in \`source\`, even when the letters they keep are the same.

- If \`target\` is empty, the answer is \`1\`: delete everything.
- If \`target\` cannot be made at all, for example because it is longer than \`source\` or because its letters appear in \`source\` in a different order, the answer is \`0\`.
- The count can be enormous. Python whole numbers grow as large as needed, so return the exact count.

Sources in the hidden tests are up to 500 characters long, and the counts run to 18 digits, far too many choices to try one at a time.`,
    examples: [
      { call: `count_ways("cocoa", "coa")`, result: "3", why: "Keep positions 0, 1 and 4, or 0, 3 and 4, or 2, 3 and 4." },
      { call: `count_ways("letter", "let")`, result: "2", why: "The e at position 4 has no t after it, so only the e at position 1 can be kept." },
      { call: `count_ways("abc", "")`, result: "1", why: "Delete everything." },
    ],
    constraints: ["0 <= len(source) <= 500", "0 <= len(target) <= 20", "Both strings contain lowercase English letters only."],
    tests: [
      { args: ["cocoa", "coa"], expected: 3, label: "letters that repeat in the source" },
      { args: ["letter", "let"], expected: 2, label: "a letter with nothing usable after it" },
      { args: ["abc", ""], expected: 1, label: "an empty target" },
      { args: ["ab", "abc"], expected: 0, label: "target longer than source", hidden: true },
      { args: ["aaaa", "aa"], expected: 6, label: "every pair of equal letters", hidden: true },
      { args: ["tac", "cat"], expected: 0, label: "the right letters in the wrong order", hidden: true },
      { args: ["", ""], expected: 1, label: "both strings empty", hidden: true },
      { argsPy: "('a' * 200, 'a' * 10)", expectedPy: "22451004309013280", label: "200 equal letters, keep any 10", hidden: true },
      {
        argsPy: "(''.join('abc'[(i * 7 + i * i // 5) % 3] for i in range(500)), 'abcabcabcabc')",
        expectedPy: "111893085007449600",
        label: "500 letters, an 18-digit count",
        hidden: true,
      },
      { argsPy: "('a' * 300, 'a' * 15 + 'b')", expected: 0, label: "300 letters and no way to finish", hidden: true },
    ],
    parSeconds: 1200,
    pattern: "dp",
    hints: {
      nudge:
        "Look at the last letter of source. Either it is deleted, or, if it matches the last letter of target, it is kept as that letter. No way of making the target does both, so the two counts add up.",
      blueprint: [
        "Make a table with one row for each start of target, beginning with the empty start, and one column for each start of source. A cell counts the ways to make that start of target from that start of source.",
        "Fill the top row with 1: an empty target can be made from anything in exactly one way, by deleting everything. The rest of the first column is 0: letters cannot come from an empty source.",
        "Fill the rest row by row. Each cell starts as the cell to its left, which counts the ways where the newest source letter is deleted.",
        "If the newest source letter equals the newest target letter, also add the cell diagonally up and to the left: the ways where that source letter is kept as the newest target letter.",
        "The bottom-right cell is the answer.",
      ],
    },
    debrief: {
      summary:
        "Every way of making the target either deletes the last source letter or keeps it as the last target letter, and no way does both, so the two counts add. Each cell needs only its left and diagonal neighbors, which are already filled, so the whole count is one pass over a table of len(target) by len(source) cells, even when the count itself has 18 digits.",
      time: "O(m * n) for target length m and source length n",
      space: "O(m * n), or O(m) with a single row of target counts updated from the end backward",
      interviewTip:
        "Ask how large the answer can get before you start. With fixed-size integers it overflows, which is why many versions ask for the count modulo a large prime. Then name the two cases for the last source letter, delete it or keep it, and say why they never count the same way twice.",
    },
    demo: () => {
      const film = new Film();
      const source = "cocoa";
      const target = "coa";
      const src = (tones: Record<number, Tone> = {}) => chars(source, { label: "source", index: true, tones });
      const tgt = (tones: Record<number, Tone> = {}) => chars(target, { label: "target", tones });
      const ways = keepChoices(source, target);
      film.add(
        "Delete letters from source, without moving the ones that are left, so that exactly target remains. Count the different ways to do it.",
        src(),
        tgt(),
      );
      ways.forEach((kept, k) => {
        const deleted = span(0, source.length - 1).filter((j) => !kept.includes(j));
        film.add(
          `Way ${k + 1}: keep positions ${listOf(kept)} and delete the rest. What is left reads "${target}".`,
          src({ ...tone(deleted, "dim"), ...tone(kept, "good") }),
          tgt(tone(span(0, target.length - 1), "good")),
        );
      });
      film.add(
        `The c at position 2 cannot team up with the o at position 1. Deleting never moves letters, so that o stays in front of that c.`,
        src({ 1: "hot", 2: "hot" }),
        tgt(),
      );
      film.add(
        `That makes ${ways.length} ways. A way is a choice of positions, so the same letters kept from different places count separately.`,
        src(),
        tgt(),
        text("answer", ways.length, "good"),
      );
      const impossible = "ac";
      film.add(
        `An empty target can be made exactly one way: delete everything. "${impossible}" cannot be made at all, because the only a is the last letter.`,
        src(),
        text(`count_ways("${source}", "")`, keepChoices(source, "").length, "good"),
        text(`count_ways("${source}", "${impossible}")`, keepChoices(source, impossible).length, "hot"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const source = "cocoa";
      const target = "coa";
      const table: (string | number)[][] = Array.from({ length: target.length + 1 }, () => Array(source.length + 1).fill(BLANK));
      const at = (i: number, j: number) => table[i][j] as number;
      const view = (tones: Record<string, Tone> = {}) =>
        grid(table, {
          label: `ways to make the start of "${target}" (rows) from the start of "${source}" (columns)`,
          rowLabels: ['""', ...target],
          colLabels: ['""', ...source],
          tones,
        });

      film.add(
        `Each cell counts the ways for the start of each string. The cell in row o, under the second c, will count the ways to make "${target.slice(0, 2)}" from "${source.slice(0, 3)}".`,
        view({ "2,3": "lit" }),
      );
      const top: Record<string, Tone> = {};
      for (let j = 0; j <= source.length; j++) {
        table[0][j] = 1;
        top[`0,${j}`] = "lit";
      }
      film.add("Top row: an empty target can be made from any start of source in exactly one way, by deleting everything. All 1.", view(top));
      const side: Record<string, Tone> = {};
      for (let i = 1; i <= target.length; i++) {
        table[i][0] = 0;
        side[`${i},0`] = "lit";
      }
      film.add("First column, below the top: a target with letters in it cannot come from an empty source. All 0.", view(side));
      for (let i = 1; i <= target.length; i++) {
        for (let j = 1; j <= source.length; j++) {
          const sc = source[j - 1];
          const tc = target[i - 1];
          const left = at(i, j - 1);
          const pair = `"${target.slice(0, i)}" from "${source.slice(0, j)}"`;
          if (sc === tc) {
            const diag = at(i - 1, j - 1);
            table[i][j] = left + diag;
            film.add(
              `${pair}: delete this last ${sc} (${waysWord(left)}, from the left), or keep it as the last ${tc} of the target (${waysWord(diag)}, from the diagonal). Together: ${left + diag}.`,
              view({ [`${i},${j - 1}`]: "cool", [`${i - 1},${j - 1}`]: "cool", [`${i},${j}`]: "lit" }),
            );
          } else {
            table[i][j] = left;
            film.add(
              `${pair}: the last source letter, ${sc}, is not ${tc}, so it has to be deleted. Copy the cell to the left: ${left}.`,
              view({ [`${i},${j - 1}`]: "cool", [`${i},${j}`]: "lit" }),
            );
          }
        }
      }
      const answer = at(target.length, source.length);
      const corner = `${target.length},${source.length}`;
      film.add(
        `The bottom-right cell covers both whole strings: ${answer} ways, the same ${answer} found by listing them.`,
        view({ [corner]: "good" }),
        text("answer", answer, "good"),
      );
      film.add(
        "Each cell needed only its left and diagonal neighbors. A 500-letter source and a 12-letter target make about 6,500 cells, quick to fill, while the count itself runs to 18 digits.",
        view({ [corner]: "good" }),
        text("answer", answer, "good"),
      );
      return film.frames;
    },
  },
];
