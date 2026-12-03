import type { Level } from "../types";
import type { Tone } from "@/lib/viz";
import { Film, cells, chars, grid, text, tone, span } from "@/lib/viz";

/**
 * Side table: backtracking. Build an answer one choice at a time, follow each
 * choice as far as it goes, and take it back when it is finished or fails.
 */

/** "a", "a and b", "a, b and c". */
const listOf = (items: (string | number)[]): string =>
  items.length <= 1 ? String(items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/** A list the way Python prints it: [5, 2]. */
const show = (xs: (string | number)[]): string => `[${xs.join(", ")}]`;

/** 4096 -> "4,096". */
const commas = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/** Every ordering of `xs`, first item varying slowest. Only used to draw the demo. */
const orderings = <T,>(xs: T[]): T[][] =>
  xs.length === 0 ? [[]] : xs.flatMap((x, i) => orderings([...xs.slice(0, i), ...xs.slice(i + 1)]).map((rest) => [x, ...rest]));

/** True if every closer has an opener before it and nothing is left open. */
const isBalanced = (s: string): boolean => {
  let open = 0;
  for (const ch of s) {
    open += ch === "(" ? 1 : -1;
    if (open < 0) return false;
  }
  return open === 0;
};

/** Every group of `nums`, repeats allowed, that totals `target`, found by trying every count of each number. Only used to draw the demo. */
const groupsTo = (nums: number[], target: number): number[][] => {
  const out: number[][] = [];
  const go = (i: number, left: number, picked: number[]) => {
    if (i === nums.length) {
      if (left === 0) out.push(picked);
      return;
    }
    for (let k = 0; k * nums[i] <= left; k++) go(i + 1, left - k * nums[i], [...picked, ...Array<number>(k).fill(nums[i])]);
  };
  go(0, target, []);
  return out;
};

/** The four side neighbors, in the order the word search tries them. */
const STEPS: [number, number, string][] = [
  [1, 0, "down"],
  [-1, 0, "up"],
  [0, 1, "right"],
  [0, -1, "left"],
];

/** The first path of cells that spells `word` in `board`, or null. Only used to draw the demo. */
const findPath = (board: string[][], word: string): [number, number][] | null => {
  const path: [number, number][] = [];
  const go = (r: number, c: number, k: number): boolean => {
    if (r < 0 || r >= board.length || c < 0 || c >= board[0].length) return false;
    if (board[r][c] !== word[k] || path.some(([pr, pc]) => pr === r && pc === c)) return false;
    path.push([r, c]);
    if (k === word.length - 1 || STEPS.some(([dr, dc]) => go(r + dr, c + dc, k + 1))) return true;
    path.pop();
    return false;
  };
  for (let r = 0; r < board.length; r++) for (let c = 0; c < board[0].length; c++) if (go(r, c, 0)) return path;
  return null;
};

/** "an e", "a b", "an r": the article a letter's spoken name takes. */
const aLetter = (ch: string): string => `${"aefhilmnorsx".includes(ch) ? "an" : "a"} ${ch}`;

/** Grid tones for a list of [row, col] cells. */
const mark = (list: [number, number][], t: Tone): Record<string, Tone> => Object.fromEntries(list.map(([r, c]) => [`${r},${c}`, t]));

/** An empty sudoku cell, as drawn. */
const BLANK = "·";

/** A grid the way Python prints it. */
const pyGrid = (g: number[][]): string => `[${g.map((row) => `[${row.join(", ")}]`).join(", ")}]`;

/** Which 3 by 3 box a cell is in, numbered 0 to 8 across and then down. */
const boxOf = (r: number, c: number): number => Math.floor(r / 3) * 3 + Math.floor(c / 3);

/** Digits 1 to 9 that are not yet in the cell's row, column or box. */
const sudokuOptions = (g: number[][], r: number, c: number): number[] =>
  span(1, 9).filter((d) => !g[r].includes(d) && !g.some((row) => row[c] === d) && !g.some((row, i) => row.some((x, j) => x === d && boxOf(i, j) === boxOf(r, c))));

/** Solves a grid, fewest options first. Only used to draw the demo. */
const solveGrid = (puzzle: number[][]): number[][] => {
  const g = puzzle.map((row) => [...row]);
  const go = (): boolean => {
    let best: { r: number; c: number; opts: number[] } | null = null;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (g[r][c] !== 0) continue;
        const opts = sudokuOptions(g, r, c);
        if (best === null || opts.length < best.opts.length) best = { r, c, opts };
      }
    }
    if (best === null) return true;
    const { r, c, opts } = best;
    for (const d of opts) {
      g[r][c] = d;
      if (go()) return true;
    }
    g[r][c] = 0;
    return false;
  };
  go();
  return g;
};

// Sudoku puzzles. Each was checked to have exactly one solution.
const SUDOKU_ONE_GAP = [
  [5, 7, 3, 2, 1, 9, 6, 4, 8],
  [2, 8, 4, 7, 5, 6, 9, 1, 3],
  [1, 6, 9, 4, 8, 3, 2, 5, 7],
  [6, 2, 7, 8, 9, 1, 5, 3, 4],
  [8, 9, 5, 3, 7, 4, 0, 2, 6],
  [3, 4, 1, 6, 2, 5, 8, 7, 9],
  [9, 3, 6, 5, 4, 2, 7, 8, 1],
  [4, 5, 8, 1, 6, 7, 3, 9, 2],
  [7, 1, 2, 9, 3, 8, 4, 6, 5],
];
const SUDOKU_ONE_GAP_SOLVED = SUDOKU_ONE_GAP.map((row, r) => row.map((d, c) => (r === 4 && c === 6 ? 1 : d)));
const SUDOKU_EASY = [
  [0, 0, 0, 0, 9, 0, 0, 4, 0],
  [7, 8, 0, 0, 6, 0, 0, 3, 0],
  [1, 2, 0, 5, 0, 0, 0, 0, 6],
  [0, 0, 0, 0, 1, 0, 8, 0, 0],
  [0, 0, 0, 0, 0, 8, 1, 0, 9],
  [0, 0, 8, 4, 0, 0, 0, 7, 3],
  [8, 3, 0, 0, 4, 6, 5, 0, 0],
  [9, 0, 0, 0, 0, 0, 0, 0, 0],
  [2, 0, 6, 1, 0, 5, 3, 9, 7],
];
const SUDOKU_EASY_SOLVED = [
  [3, 6, 5, 8, 9, 7, 2, 4, 1],
  [7, 8, 4, 2, 6, 1, 9, 3, 5],
  [1, 2, 9, 5, 3, 4, 7, 8, 6],
  [6, 9, 2, 7, 1, 3, 8, 5, 4],
  [4, 7, 3, 6, 5, 8, 1, 2, 9],
  [5, 1, 8, 4, 2, 9, 6, 7, 3],
  [8, 3, 7, 9, 4, 6, 5, 1, 2],
  [9, 5, 1, 3, 7, 2, 4, 6, 8],
  [2, 4, 6, 1, 8, 5, 3, 9, 7],
];
/** A puzzle part way through being solved, small enough to follow one guess, one dead end and one undo. */
const SUDOKU_XRAY = [
  [3, 9, 6, 5, 1, 8, 7, 4, 2],
  [5, 8, 4, 6, 7, 2, 9, 3, 1],
  [1, 7, 2, 0, 4, 0, 6, 8, 5],
  [2, 0, 0, 8, 6, 7, 4, 0, 3],
  [9, 4, 8, 2, 3, 5, 1, 6, 7],
  [7, 6, 3, 1, 9, 4, 0, 0, 8],
  [6, 3, 0, 0, 5, 0, 8, 0, 4],
  [8, 0, 7, 0, 2, 0, 0, 0, 6],
  [4, 0, 0, 0, 8, 6, 0, 0, 9],
];

export const backtracking: Level[] = [
  {
    id: "subsets",
    tier: 3,
    table: "backtracking",
    prep: ["recursion", "lists", "big-o"],
    title: "Every Subset",
    blurb: "List every group of numbers you could pick from a list.",
    fn: "subsets",
    starter: `def subsets(nums):
    # Return a list of every subset of nums, the empty one included, like [[], [4], [7], [4, 7]].
    pass
`,
    statement: `You get a list of different whole numbers, \`nums\`. A **subset** is any selection of those numbers: none of them, some of them, or all of them. Return a list of every subset, each one written as a list.

- The empty subset \`[]\` counts, and so does the whole list.
- Order does not matter at either level. The subsets may come back in any order, and the numbers inside a subset may be in any order, so \`[7, 4]\` and \`[4, 7]\` are the same subset.
- Each subset must appear exactly once.
- If \`nums\` is empty, its only subset is the empty one, so return \`[[]]\`.

Every extra number doubles the count: 3 numbers have 8 subsets, and 12 numbers have 4,096.`,
    examples: [
      { call: "subsets([4, 7])", result: "[[], [4], [7], [4, 7]]" },
      {
        call: "subsets([5, 2, 9])",
        result: "[[], [5], [2], [9], [5, 2], [5, 9], [2, 9], [5, 2, 9]]",
        why: "Eight subsets. Any order is accepted, for the list and inside each subset.",
      },
      { call: "subsets([])", result: "[[]]", why: "An empty list still has one subset: the empty one." },
    ],
    constraints: ["0 <= len(nums) <= 12", "-100 <= nums[i] <= 100", "All the numbers in nums are different."],
    tests: [
      { args: [[4, 7]], expected: [[], [4], [7], [4, 7]], label: "two numbers" },
      { args: [[5, 2, 9]], expected: [[], [5], [2], [9], [5, 2], [5, 9], [2, 9], [5, 2, 9]], label: "three numbers" },
      { args: [[]], expected: [[]], label: "an empty list", hidden: true },
      { args: [[-3]], expected: [[], [-3]], label: "a single number", hidden: true },
      {
        args: [[0, -1, 6, -8]],
        expected: [[], [0], [-1], [6], [-8], [0, -1], [0, 6], [0, -8], [-1, 6], [-1, -8], [6, -8], [0, -1, 6], [0, -1, -8], [0, 6, -8], [-1, 6, -8], [0, -1, 6, -8]],
        label: "zero and negative numbers",
        hidden: true,
      },
      {
        args: [[100, -100, 50, -50, 1, 0, 99]],
        expectedPy: "(lambda it, a: [list(c) for k in range(len(a) + 1) for c in it.combinations(a, k)])(__import__('itertools'), [100, -100, 50, -50, 1, 0, 99])",
        label: "seven numbers, 128 subsets",
        hidden: true,
      },
      {
        args: [[31, -8, 14, 0, 77, -25, 3, 62, -11, 9, 48, -40]],
        expectedPy:
          "(lambda it, a: [list(c) for k in range(len(a) + 1) for c in it.combinations(a, k)])(__import__('itertools'), [31, -8, 14, 0, 77, -25, 3, 62, -11, 9, 48, -40])",
        label: "twelve numbers, 4,096 subsets",
        hidden: true,
      },
    ],
    comparator: "unordered_nested",
    parSeconds: 540,
    pattern: "backtracking",
    hints: {
      nudge:
        "Every subset with something in it is a smaller subset plus one more number. If you only ever add a number that sits later in the list than the last one you added, no subset can be built twice.",
      blueprint: [
        "Keep one list for the subset being built, and an output list. The subset starts empty.",
        "Write a helper that takes a starting position. The first thing it does is save a copy of the current subset to the output, because every subset it reaches is an answer.",
        "Then, for each position from the start to the end of nums, add that number to the subset and call the helper again with the next position along.",
        "When that call returns, remove the number you added, so the next number in the loop starts from the same subset.",
        "Save copies, not the list itself. The one list keeps changing, and saved references to it would all end up empty.",
        "Call the helper from position 0 and return the output.",
      ],
    },
    debrief: {
      summary:
        "Each subset is reached exactly once: by adding its numbers in the order they sit in the list. Starting each loop one past the last number used is what rules out repeats like [7, 4]. Adding a number, exploring, then removing it lets one list serve the whole search, and that add, explore, remove rhythm is the shape every problem on this table shares.",
      time: "O(n * 2^n)",
      space: "O(n) besides the output",
      interviewTip:
        "Python's itertools.combinations can produce these, so mention it, but expect to be asked for the search by hand. Point out the copy when you save a subset; forgetting it is the classic bug. A second way worth naming: for each number, either leave it out or put it in, which gives the same 2^n subsets.",
    },
    demo: () => {
      const film = new Film();
      const nums = [5, 2, 9];
      const n = nums.length;
      // Every subset, as the positions it uses, grouped by how many numbers it holds.
      const bySize: number[][][] = Array.from({ length: n + 1 }, () => []);
      for (let mask = 0; mask < 2 ** n; mask++) {
        const picked = span(0, n - 1).filter((i) => mask & (1 << i));
        bySize[picked.length].push(picked);
      }
      const name = (picked: number[]) => show(picked.map((i) => nums[i]));
      const pick = (picked: number[]) =>
        cells(nums, { label: name(picked), tones: { ...tone(span(0, n - 1), "dim"), ...tone(picked, "good") } });
      film.add(
        "You get a list of different numbers. A subset is any selection of them: none, some or all of them. The task is to list every subset.",
        cells(nums, { label: "nums" }),
      );
      let found = 1;
      film.add("Choosing no numbers counts. The empty subset, [], is always one of the answers.", pick([]), text("found so far", found, "good"));
      for (let size = 1; size <= n; size++) {
        const group = bySize[size];
        found += group.length;
        film.add(
          size === n
            ? `Choosing all ${n} gives one more: ${name(group[0])}.`
            : `Choosing ${size} of the numbers gives ${group.length} subsets: ${listOf(group.map(name))}.`,
          ...group.map(pick),
          text("found so far", found, "good"),
        );
      }
      film.add(
        "Order does not matter. [9, 5] is the same subset as [5, 9], so it must not be listed a second time.",
        cells([9, 5], { label: "[9, 5]", tones: tone([0, 1], "hot") }),
        cells([5, 9], { label: "[5, 9]", tones: tone([0, 1], "good") }),
      );
      film.add(
        `That is all of them: ${found} subsets, returned in any order. Each extra number doubles the count, so 12 numbers give ${commas(2 ** 12)}.`,
        cells(nums, { label: "nums" }),
        text("answer", `${found} subsets`, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [5, 2, 9];
      const n = nums.length;
      const at: number[] = []; // positions in nums of the numbers in the subset, in the order added
      const subset = () => at.map((i) => nums[i]);
      let recorded = 1;
      let undone: number[] = []; // numbers taken off since the last frame
      const numsRow = (t: Record<number, Tone> = {}) => cells(nums, { label: "nums", index: true, tones: { ...tone(at, "cool"), ...t } });
      const subsetRow = (t: Tone) => cells(subset(), { label: "subset being built", tones: tone(span(0, at.length - 1), t) });
      film.add(
        "Build subsets in one list, adding numbers left to right. Start with nothing chosen. The empty subset is an answer, so record it.",
        numsRow(),
        subsetRow("good"),
        text("subsets recorded", recorded, "good"),
      );
      const build = (start: number) => {
        for (let i = start; i < n; i++) {
          if (undone.length) {
            film.add(
              `Nothing comes after ${undone[0]} to add, so that branch is finished. Undo: take off ${listOf(undone)}. The subset is ${at.length ? `back to ${show(subset())}` : "empty again"}, and the next number to try here is ${nums[i]}.`,
              numsRow({ [i]: "lit" }),
              subsetRow("cool"),
              text("subsets recorded", recorded),
            );
            undone = [];
          }
          at.push(i);
          recorded++;
          film.add(
            `Add ${nums[i]}. ${show(subset())} is a new subset: record it.${i === n - 1 ? ` ${nums[i]} is the last number, so there is nothing after it to add.` : ` From here, only numbers after ${nums[i]} may be added.`}`,
            numsRow({ [i]: "lit" }),
            subsetRow("good"),
            text("subsets recorded", recorded, "good"),
          );
          build(i + 1);
          at.pop();
          undone.push(nums[i]);
        }
      };
      build(0);
      film.add(
        `Undo ${listOf(undone)}. The subset is empty again and every number has had its turn, so the search is over. Each subset was recorded exactly once: ${recorded} in all.`,
        numsRow(),
        subsetRow("good"),
        text("answer", `${recorded} subsets`, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "permutations",
    tier: 3,
    table: "backtracking",
    prep: ["recursion", "lists", "big-o"],
    title: "Every Ordering",
    blurb: "List every order a handful of numbers can stand in.",
    fn: "permutations",
    starter: `def permutations(nums):
    # Return a list of every ordering of nums, like [[3, 8], [8, 3]].
    pass
`,
    statement: `You get a list of different whole numbers, \`nums\`. Return every way to line all of them up in a row, each ordering written as a list.

- Every ordering uses each number exactly once.
- Order **inside** an ordering matters. \`[3, 8]\` and \`[8, 3]\` are two different orderings, and both must be in the answer.
- The orderings themselves may come back in any order.
- Each ordering must appear exactly once.
- An empty list has exactly one ordering, the empty one, so return \`[[]]\`.

The count grows fast: 3 numbers have 6 orderings, and 7 numbers have 5,040.`,
    examples: [
      { call: "permutations([3, 8])", result: "[[3, 8], [8, 3]]" },
      {
        call: "permutations([6, 1, 4])",
        result: "[[6, 1, 4], [6, 4, 1], [1, 6, 4], [1, 4, 6], [4, 6, 1], [4, 1, 6]]",
        why: "Six orderings. The list of them may be in any order.",
      },
      { call: "permutations([42])", result: "[[42]]" },
    ],
    constraints: ["0 <= len(nums) <= 7", "-50 <= nums[i] <= 50", "All the numbers in nums are different."],
    tests: [
      { args: [[3, 8]], expected: [[3, 8], [8, 3]], label: "two numbers" },
      { args: [[6, 1, 4]], expected: [[6, 1, 4], [6, 4, 1], [1, 6, 4], [1, 4, 6], [4, 6, 1], [4, 1, 6]], label: "three numbers" },
      { args: [[42]], expected: [[42]], label: "a single number", hidden: true },
      { args: [[]], expected: [[]], label: "an empty list", hidden: true },
      {
        args: [[-2, 0, 5, -9]],
        expectedPy: "[list(p) for p in __import__('itertools').permutations([-2, 0, 5, -9])]",
        label: "zero and negative numbers",
        hidden: true,
      },
      {
        args: [[12, -5, 40, 7, 0, -19]],
        expectedPy: "[list(p) for p in __import__('itertools').permutations([12, -5, 40, 7, 0, -19])]",
        label: "six numbers, 720 orderings",
        hidden: true,
      },
      {
        args: [[12, -5, 40, 7, 0, -19, 23]],
        expectedPy: "[list(p) for p in __import__('itertools').permutations([12, -5, 40, 7, 0, -19, 23])]",
        label: "seven numbers, 5,040 orderings",
        hidden: true,
      },
    ],
    comparator: "unordered",
    parSeconds: 600,
    pattern: "backtracking",
    hints: {
      nudge:
        "Fill the row one spot at a time, from left to right. What do you need to remember, at each spot, to know which numbers are still allowed to go there?",
      blueprint: [
        "Keep one list for the ordering being built, a list of True or False marks saying which positions of nums are already used, and an output list.",
        "Write a helper. If the ordering is as long as nums, save a copy of it to the output and return.",
        "Otherwise loop over nums and skip every number that is already marked as used.",
        "For an unused number: mark it used, add it to the end of the ordering, and call the helper.",
        "When the call returns, remove the number from the ordering and clear its mark, so the next number in the loop can take that spot.",
        "Call the helper once and return the output.",
      ],
    },
    debrief: {
      summary:
        "Each level of the search fills one spot, and the used marks make sure every number appears once per ordering. Clearing the mark and removing the number after each call puts everything back exactly as it was, so the next candidate for that spot starts clean. Most of the time goes into writing out the answer itself: n factorial orderings, each n long.",
      time: "O(n * n!)",
      space: "O(n) besides the output",
      interviewTip:
        "Mention itertools.permutations, then expect to write the search by hand. Say how you track what is used: a list of marks by position answers in one step, while asking whether a number is already in the ordering scans it. Swapping numbers in place inside nums is another common way, and worth naming.",
    },
    demo: () => {
      const film = new Film();
      const nums = [6, 1, 4];
      const all = orderings(nums);
      film.add(
        "You get a list of different numbers. The task is to list every order they can be lined up in. Each ordering uses every number exactly once.",
        cells(nums, { label: "nums" }),
      );
      let found = 0;
      for (const first of nums) {
        const group = all.filter((o) => o[0] === first);
        found += group.length;
        film.add(
          `The orderings that start with ${first}: ${listOf(group.map(show))}.`,
          ...group.map((o) => cells(o, { label: show(o), tones: { ...tone(span(1, o.length - 1), "good"), 0: "lit" } })),
          text("found so far", found, "good"),
        );
      }
      const flipped = [...nums].reverse();
      film.add(
        `Order inside an answer matters. ${show(nums)} and ${show(flipped)} hold the same numbers, but they are different orderings and both belong in the answer.`,
        cells(nums, { label: show(nums), tones: tone(span(0, nums.length - 1), "good") }),
        cells(flipped, { label: show(flipped), tones: tone(span(0, nums.length - 1), "good") }),
      );
      film.add(
        `There are ${nums.length} choices for the first spot, then ${nums.length - 1}, then 1: ${all.length} orderings, returned in any order. Seven numbers give ${commas(orderings(span(1, 7)).length)}.`,
        cells(nums, { label: "nums" }),
        text("answer", `${all.length} orderings`, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [6, 1, 4];
      const n = nums.length;
      const used = nums.map(() => false);
      const path: number[] = []; // positions in nums, in the order they were placed
      let found = 0;
      let undone: number[] = []; // positions freed since the last frame
      const label = "ordering being built";
      const numsRow = (t: Record<number, Tone> = {}) => cells(nums, { label: "nums", index: true, tones: t });
      film.add(
        "Fill the spots from left to right. Each spot may take any number that is not used yet. Numbers already in the ordering are shown in blue.",
        numsRow(),
        cells([], { label }),
        text("orderings found", 0),
      );
      const build = () => {
        if (path.length === n) return;
        for (let i = 0; i < n; i++) {
          if (used[i]) continue;
          const skipped = span(0, i - 1).filter((j) => used[j]);
          const back = undone.length
            ? `Undo: take ${listOf(undone.map((j) => nums[j]))} back out, so ${undone.length === 1 ? "it is" : "they are"} free again. `
            : "";
          undone = [];
          const skip = skipped.length ? `${listOf(skipped.map((j) => nums[j]))} ${skipped.length === 1 ? "is" : "are"} already used. ` : "";
          used[i] = true;
          path.push(i);
          const done = path.length === n;
          if (done) found++;
          const ordering = show(path.map((j) => nums[j]));
          film.add(
            done
              ? `${back}${skip}Put ${nums[i]} in spot ${path.length}. Every number is placed, so ${ordering} is a complete ordering. Record it.`
              : `${back}${skip}Put ${nums[i]} in spot ${path.length} and mark it used.`,
            numsRow({ ...tone(path.slice(0, -1), "cool"), [i]: "lit" }),
            cells(
              path.map((j) => nums[j]),
              { label, tones: done ? tone(span(0, n - 1), "good") : { ...tone(span(0, path.length - 2), "cool"), [path.length - 1]: "lit" } },
            ),
            text("orderings found", found, done ? "good" : undefined),
          );
          build();
          used[i] = false;
          path.pop();
          undone.push(i);
        }
      };
      build();
      film.add(
        `Undo ${listOf(undone.map((j) => nums[j]))}. Every number has had its turn in every spot, so the search is over: ${found} orderings, each found once.`,
        numsRow(),
        cells([], { label }),
        text("answer", `${found} orderings`, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "generate-parentheses",
    tier: 3,
    table: "backtracking",
    prep: ["recursion", "strings", "big-o"],
    title: "Bracket Builder",
    blurb: "Write out every balanced string of n bracket pairs.",
    fn: "balanced_strings",
    starter: `def balanced_strings(n):
    # Return a list of every balanced string of n "(" and n ")", like ["(())", "()()"].
    pass
`,
    statement: `You get a whole number \`n\`. Return every string made of exactly \`n\` opening brackets \`(\` and \`n\` closing brackets \`)\` that is **balanced**.

Balanced means that, reading from left to right, every \`)\` closes an earlier \`(\` that is still open, and nothing is left open at the end. So \`"(())"\` and \`"()()"\` are balanced, while \`"())("\` is not: its second \`)\` arrives when nothing is open.

- Return a list of strings. They may come back in any order.
- Each balanced string must appear exactly once.
- When \`n\` is 0, the only answer is the empty string, so return \`[""]\`.

The count grows fast: 9 pairs make 4,862 balanced strings.`,
    examples: [
      { call: "balanced_strings(1)", result: `["()"]` },
      { call: "balanced_strings(2)", result: `["(())", "()()"]` },
      { call: "balanced_strings(3)", result: `["((()))", "(()())", "(())()", "()(())", "()()()"]`, why: "Five strings. Any order is accepted." },
    ],
    constraints: ["0 <= n <= 9"],
    tests: [
      { args: [1], expected: ["()"], label: "one pair" },
      { args: [2], expected: ["(())", "()()"], label: "two pairs" },
      { args: [3], expected: ["((()))", "(()())", "(())()", "()(())", "()()()"], label: "three pairs" },
      { args: [0], expected: [""], label: "zero pairs", hidden: true },
      {
        args: [4],
        expected: [
          "(((())))",
          "((()()))",
          "((())())",
          "((()))()",
          "(()(()))",
          "(()()())",
          "(()())()",
          "(())(())",
          "(())()()",
          "()((()))",
          "()(()())",
          "()(())()",
          "()()(())",
          "()()()()",
        ],
        label: "four pairs, including (())(())",
        hidden: true,
      },
      {
        args: [6],
        expectedPy:
          "(lambda it, n: [''.join('(' if i in s else ')' for i in range(2 * n)) for s in (set(t) for t in it.combinations(range(2 * n), n) if all(p <= 2 * k for k, p in enumerate(t)))])(__import__('itertools'), 6)",
        label: "six pairs, 132 strings",
        hidden: true,
      },
      {
        args: [9],
        expectedPy:
          "(lambda it, n: [''.join('(' if i in s else ')' for i in range(2 * n)) for s in (set(t) for t in it.combinations(range(2 * n), n) if all(p <= 2 * k for k, p in enumerate(t)))])(__import__('itertools'), 9)",
        label: "nine pairs, 4,862 strings",
        hidden: true,
      },
    ],
    comparator: "unordered",
    parSeconds: 600,
    pattern: "backtracking",
    hints: {
      nudge:
        "Build each string one bracket at a time. Two running counts are enough to say which brackets are allowed next, so a string that could never end up balanced is never started.",
      blueprint: [
        "Keep the string being built (a list of characters works well) and two counts: openers used and closers used.",
        "When the closers used reach n, the string is complete and balanced. Join it and save it.",
        "An opener is allowed while fewer than n openers have been used. Add it, build on from there, then remove it.",
        "A closer is allowed only while fewer closers than openers have been used, so that something is open for it to close. Add it, build on, then remove it.",
        "Start from an empty string with both counts at zero, and return everything saved.",
      ],
    },
    debrief: {
      summary:
        "The two rules keep every partial string finishable: there is always an opener left to use or an open bracket left to close. So the search never wanders down a dead end, and every answer is built exactly once. Writing out all 2^(2n) strings of brackets and filtering also works here, but it looks at 262,144 strings for n = 9 to keep 4,862.",
      time: "Proportional to the answers times n, about O(4^n / sqrt(n))",
      space: "O(n) besides the output",
      interviewTip:
        "State the two rules before you code: an opener while fewer than n are used, a closer only while fewer closers than openers are used. Then mention that generate-and-filter is the slow alternative, and that this version never builds a string it has to throw away.",
    },
    demo: () => {
      const film = new Film();
      const n = 3;
      const all: string[] = [];
      for (let mask = 0; mask < 2 ** (2 * n); mask++) {
        const s = span(0, 2 * n - 1)
          .map((i) => (mask & (1 << (2 * n - 1 - i)) ? ")" : "("))
          .join("");
        if (isBalanced(s)) all.push(s);
      }
      film.add(
        `n is the number of bracket pairs. Every answer uses n openers and n closers, so for n = ${n} each string is ${2 * n} characters long.`,
        text("n", n),
      );
      const good = "(())()";
      film.add(
        `"${good}" is balanced. Reading left to right, each closer finds an earlier opener that is still open, and nothing is open at the end.`,
        chars(good, { label: "balanced", tones: tone(span(0, good.length - 1), "good") }),
      );
      const bad = "())(()";
      let open = 0;
      let breaks = -1;
      [...bad].forEach((ch, i) => {
        open += ch === "(" ? 1 : -1;
        if (open < 0 && breaks < 0) breaks = i;
      });
      film.add(
        `"${bad}" has the right counts but is not balanced. Its closer at position ${breaks} arrives when nothing is open.`,
        chars(bad, { label: "not balanced", index: true, tones: { [breaks]: "hot" } }),
      );
      const half = Math.ceil(all.length / 2);
      film.add(
        `Here are the balanced strings for n = ${n}.`,
        ...all.slice(0, half).map((s) => chars(s, { tones: tone(span(0, s.length - 1), "good") })),
        text("found so far", half, "good"),
      );
      film.add(
        all.length - half === 1 ? "And one more." : `And ${all.length - half} more.`,
        ...all.slice(half).map((s) => chars(s, { tones: tone(span(0, s.length - 1), "good") })),
        text("found so far", all.length, "good"),
      );
      film.add(
        `So for n = ${n} the answer is these ${all.length} strings, in any order, each once. For n = 1 it is only "()", and for n = 0 it is the empty string.`,
        text("n", n),
        text("answer", `${all.length} strings`, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const n = 2;
      const path: string[] = [];
      let opened = 0;
      let closed = 0;
      let found = 0;
      let undone = 0; // brackets removed since the last frame
      const label = "string so far";
      const counts = () => [text("openers left", n - opened), text("open right now", opened - closed)];
      const backNote = () => {
        if (!undone) return "";
        const note = `Undo the last ${undone === 1 ? "bracket" : `${undone} brackets`}, back to ${path.length ? `"${path.join("")}"` : "the empty string"}. `;
        undone = 0;
        return note;
      };
      film.add(
        `Build the string one bracket at a time, trying an opener first and then a closer. An opener is allowed while fewer than ${n} are used. A closer is allowed only if something is open.`,
        cells([], { label }),
        ...counts(),
        text("strings found", 0),
      );
      const build = () => {
        if (closed === n) return;
        if (opened < n) {
          const back = backNote();
          path.push("(");
          opened++;
          film.add(
            `${back}Add an opener. That is ${opened} of the ${n} allowed.`,
            cells(path, { label, tones: { ...tone(span(0, path.length - 2), "cool"), [path.length - 1]: "lit" } }),
            ...counts(),
            text("strings found", found),
          );
          build();
          path.pop();
          opened--;
          undone++;
        }
        const back = backNote();
        if (closed < opened) {
          const noOpeners = opened === n ? "No openers are left. " : "";
          path.push(")");
          closed++;
          const done = closed === n;
          if (done) found++;
          film.add(
            done
              ? `${back}${noOpeners}Add a closer. Every bracket is placed and every one is closed: "${path.join("")}" is balanced. Record it.`
              : `${back}${noOpeners}Add a closer. It closes the newest opener that is still open.`,
            cells(path, { label, tones: done ? tone(span(0, path.length - 1), "good") : { ...tone(span(0, path.length - 2), "cool"), [path.length - 1]: "lit" } }),
            ...counts(),
            text("strings found", found, done ? "good" : undefined),
          );
          build();
          path.pop();
          closed--;
          undone++;
        } else {
          film.add(
            `${back}Try a closer: nothing is open right now, so it would have nothing to close. Not allowed, and nothing else is left to try here.`,
            cells([...path, ")"], { label, tones: { ...tone(span(0, path.length - 1), "cool"), [path.length]: "hot" } }),
            ...counts(),
            text("strings found", found),
          );
        }
      };
      build();
      film.add(
        `Every allowed choice has been tried. The search found ${found} balanced strings and never built a string it had to throw away.`,
        cells([], { label }),
        ...counts(),
        text("answer", `${found} strings`, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "combination-sum",
    tier: 4,
    table: "backtracking",
    prep: ["recursion", "lists", "big-o"],
    title: "Sums to a Target",
    blurb: "Find every group of numbers, repeats allowed, that adds up to the target.",
    fn: "combinations_to",
    starter: `def combinations_to(candidates, target):
    # Return every group of candidates (repeats allowed) that adds up to target, like [[3, 3, 4], [3, 7]].
    pass
`,
    statement: `You get a list of different positive whole numbers, \`candidates\`, and a positive whole number, \`target\`. Return every combination of candidates that adds up to exactly \`target\`, each one written as a list.

- A number may be used as many times as you like in one combination.
- A combination is a group, not a sequence. \`[3, 7]\` and \`[7, 3]\` are the same combination, so only one of them may appear.
- Each combination must appear exactly once. The combinations may come back in any order, and so may the numbers inside each one.
- If nothing adds up to \`target\`, return an empty list.

The bigger tests have many small numbers and a target of 60. Building sums in every possible order and removing the repeats afterwards runs out of time on them.`,
    examples: [
      {
        call: "combinations_to([3, 7, 4], 10)",
        result: "[[3, 3, 4], [3, 7]]",
        why: "3 + 3 + 4 and 3 + 7. The 3 may repeat, and [7, 3] would be the same group as [3, 7].",
      },
      { call: "combinations_to([5, 2], 9)", result: "[[2, 2, 5]]" },
      { call: "combinations_to([6, 8], 5)", result: "[]", why: "Every number is bigger than 5." },
    ],
    constraints: [
      "1 <= len(candidates) <= 30",
      "2 <= candidates[i] <= 60, and all of them are different",
      "1 <= target <= 60",
      "No answer holds more than 2,000 combinations.",
    ],
    tests: [
      { args: [[3, 7, 4], 10], expected: [[3, 3, 4], [3, 7]], label: "a number used twice" },
      { args: [[5, 2], 9], expected: [[2, 2, 5]], label: "one number repeated" },
      { args: [[6, 8], 5], expected: [], label: "every number is too big" },
      { args: [[4, 2, 8], 8], expected: [[2, 2, 2, 2], [2, 2, 4], [4, 4], [8]], label: "the target is one of the numbers", hidden: true },
      { args: [[12, 30, 3], 9], expected: [[3, 3, 3]], label: "numbers larger than the target", hidden: true },
      { args: [[7], 20], expected: [], label: "one number that never lands on the target", hidden: true },
      { args: [[2], 1], expected: [], label: "a target smaller than every number", hidden: true },
      {
        args: [[6, 9, 4, 15, 7, 11, 10, 13], 60],
        expectedPy:
          "(lambda go: go(go, sorted([6, 9, 4, 15, 7, 11, 10, 13]), 60))(lambda go, c, t: [[]] if t == 0 else [] if not c or c[0] > t else [[c[0]] + r for r in go(go, c, t - c[0])] + go(go, c[1:], t))",
        label: "a target of 60, 441 combinations",
        hidden: true,
      },
      {
        args: [[17, 2, 29, 5, 11, 3, 23, 7, 19, 13], 60],
        expectedPy:
          "(lambda go: go(go, sorted([17, 2, 29, 5, 11, 3, 23, 7, 19, 13]), 60))(lambda go, c, t: [[]] if t == 0 else [] if not c or c[0] > t else [[c[0]] + r for r in go(go, c, t - c[0])] + go(go, c[1:], t))",
        label: "ten small numbers, 1,839 combinations",
        hidden: true,
      },
    ],
    comparator: "unordered_nested",
    parSeconds: 840,
    pattern: "backtracking",
    hints: {
      nudge:
        "Repeats like [7, 3] appear when the same group gets built in a different order. If every combination is built in one fixed order, for example never picking a number that sits earlier in the list than the last one picked, each group can only be built once.",
      blueprint: [
        "Sort the candidates, so that once one number is too big, every number after it is too big as well.",
        "Keep one list for the combination being built, and track how much is still needed. That starts at target.",
        "Write a helper that takes a starting position and the amount still needed. If the amount is 0, save a copy of the combination and return.",
        "Otherwise loop from the starting position to the end, and stop the loop as soon as a number is bigger than the amount still needed.",
        "For each number that fits: add it, call the helper with the same position (so it may repeat) and the smaller amount, then remove it.",
        "Call the helper from position 0 with the whole target, and return everything saved.",
      ],
    },
    debrief: {
      summary:
        "Passing the same position down lets a number repeat, and never going back to an earlier position stops a group from being built in a second order. Sorting lets each loop stop at the first number that is too big, cutting off every branch that could never reach the target. Building ordered sums and removing repeats gives the same answer, but on the ten-number test it would walk through more than 4 billion sums to keep 1,839 groups.",
      time: "Exponential in the worst case, about O(n^(target / smallest)), but cut down to near the size of the answer by stopping early",
      space: "O(target / smallest) for the combination being built and the recursion",
      interviewTip:
        "Explain the duplicate rule before you code: the recursive call starts at the current position, not at 0 (which builds every order) and not at the next one (which forbids repeats). Expect the follow-up where each number may be used only once and the list has duplicates; that version moves to the next position and skips equal neighbors.",
    },
    demo: () => {
      const film = new Film();
      const candidates = [3, 7, 4];
      const target = 10;
      const groups = groupsTo(candidates, target);
      const total = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
      film.add(
        "You get a list of different numbers and a target. Pick numbers that add up to exactly the target. Any number may be picked more than once.",
        cells(candidates, { label: "candidates" }),
        text("target", target),
      );
      for (const g of groups) {
        const twice = g.find((x, i) => g.indexOf(x) !== i);
        film.add(
          `${g.join(" + ")} = ${total(g)}. ${twice === undefined ? "That is one combination." : `The ${twice} is used more than once, which is allowed.`}`,
          cells(g, { label: "a combination", tones: tone(span(0, g.length - 1), "good") }),
          text("target", target),
          text("total", total(g), "good"),
        );
      }
      const first = groups.find((g) => new Set(g).size === g.length && g.length > 1) ?? groups[0];
      const flipped = [...first].reverse();
      film.add(
        `${flipped.join(" + ")} is the same group as ${first.join(" + ")}, only in another order. It must not appear a second time.`,
        cells(flipped, { label: "the same group again", tones: tone(span(0, flipped.length - 1), "hot") }),
        cells(first, { label: "already counted", tones: tone(span(0, first.length - 1), "good") }),
      );
      const x = [...candidates].sort((a, b) => b - a).find((v) => target % v !== 0 && Math.floor(target / v) >= 2) ?? candidates[0];
      const short = Array<number>(Math.floor(target / x)).fill(x);
      const over = [...short, x];
      film.add(
        `Most groups miss. ${short.join(" + ")} is ${total(short)}, short of ${target}. One more ${x} makes ${total(over)}, which is too much.`,
        cells(short, { label: `total ${total(short)}`, tones: tone(span(0, short.length - 1), "hot") }),
        cells(over, { label: `total ${total(over)}`, tones: tone(span(0, over.length - 1), "hot") }),
        text("target", target),
      );
      film.add(
        `So the answer is ${listOf(groups.map(show))}: ${groups.length} combinations, in any order. When no group works, the answer is an empty list.`,
        cells(candidates, { label: "candidates" }),
        text("target", target),
        text("answer", `${groups.length} combinations`, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [3, 7, 4].sort((a, b) => a - b);
      const target = 10;
      const path: number[] = []; // positions in nums, in the order added
      let left = target;
      let found = 0;
      let undone: number[] = []; // numbers taken off since the last frame
      const numsRow = (start: number, t: Record<number, Tone> = {}) =>
        cells(nums, { label: "candidates, sorted", index: true, tones: { ...tone(span(0, start - 1), "dim"), ...t } });
      const pathRow = (t: Record<number, Tone>) => cells(path.map((j) => nums[j]), { label: "combination being built", tones: t });
      film.add(
        "Sort the numbers first. Build each combination in sorted order: after a number, only that number or a later one may follow. That way every group is built exactly once.",
        numsRow(0),
        pathRow({}),
        text("still needed", left),
        text("combinations found", 0),
      );
      const build = (start: number) => {
        if (left === 0) return;
        for (let i = start; i < nums.length; i++) {
          if (nums[i] > left) break; // sorted: everything after this is too big as well
          if (undone.length) {
            film.add(
              `Nothing more can follow there, so undo: take off ${listOf(undone)}. The combination is ${path.length ? `back to ${show(path.map((j) => nums[j]))}` : "empty again"}, still needing ${left}. Next, try ${nums[i]}.`,
              numsRow(start, { [i]: "lit" }),
              pathRow(tone(span(0, path.length - 1), "cool")),
              text("still needed", left),
              text("combinations found", found),
            );
            undone = [];
          }
          path.push(i);
          left -= nums[i];
          const done = left === 0;
          const stuck = !done && nums[i] > left;
          if (done) found++;
          const earlier = nums.slice(0, i);
          let note: string;
          if (done) note = `Add ${nums[i]}. ${show(path.map((j) => nums[j]))} adds up to exactly ${target}. Record it.`;
          else if (stuck) note = `Add ${nums[i]}, leaving ${left} still needed. Even the smallest number allowed next, ${nums[i]}, is bigger than ${left}. Dead end.`;
          else if (earlier.length && path.length === 1)
            note = `Add ${nums[i]}, leaving ${left} still needed. ${listOf(earlier)} ${earlier.length === 1 ? "comes" : "come"} earlier in the sorted list, so ${earlier.length === 1 ? "it" : "they"} may not follow.`;
          else note = `Add ${nums[i]}, leaving ${left} still needed.`;
          film.add(
            note,
            numsRow(i, { [i]: "lit" }),
            pathRow(done ? tone(span(0, path.length - 1), "good") : { ...tone(span(0, path.length - 2), "cool"), [path.length - 1]: stuck ? "hot" : "lit" }),
            text("still needed", left, done ? "good" : stuck ? "hot" : undefined),
            text("combinations found", found, done ? "good" : undefined),
          );
          build(i);
          path.pop();
          left += nums[i];
          undone.push(nums[i]);
        }
      };
      build(0);
      film.add(
        `Undo ${listOf(undone)}. Every number has had its turn, so the search is over: ${found} combinations, each built once.`,
        numsRow(0),
        pathRow({}),
        text("still needed", left),
        text("answer", `${found} combinations`, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "word-in-grid",
    tier: 4,
    table: "backtracking",
    prep: ["recursion", "grids", "strings"],
    title: "Word in the Grid",
    blurb: "Can a word be traced through a grid of letters?",
    fn: "word_exists",
    starter: `def word_exists(board, word):
    # Return True if word can be traced through side-by-side cells of board, using no cell twice.
    pass
`,
    statement: `You get a grid of letters, \`board\`, as a list of rows. Each row is a list of one-letter strings. You also get a string, \`word\`. Return \`True\` if the word can be traced through the grid, and \`False\` if it cannot.

Tracing a word means picking one cell for each of its letters, in order, so that:

- each cell holds the matching letter,
- each cell touches the one before it on a side: up, down, left or right (diagonal neighbors do not count), and
- no cell is used more than once in the same word.

The path may start anywhere and turn as often as it likes. Return a real boolean, not the path.

Some boards repeat one letter in every cell, which makes the number of possible paths enormous.`,
    examples: [
      { call: `word_exists([["s", "t", "o", "p"], ["a", "e", "r", "n"], ["l", "i", "d", "e"]], "store")`, result: "True", why: "s, t, o go right along the top row, then down to r and left to e." },
      { call: `word_exists([["s", "t", "o", "p"], ["a", "e", "r", "n"], ["l", "i", "d", "e"]], "tide")`, result: "False", why: "Every letter is there, but the t and the i do not touch." },
      { call: `word_exists([["s", "t", "o", "p"], ["a", "e", "r", "n"], ["l", "i", "d", "e"]], "toot")`, result: "False", why: "The path would need the only o twice." },
    ],
    constraints: [
      "1 <= number of rows <= 6 and 1 <= number of columns <= 6",
      "1 <= len(word) <= 18",
      "board and word hold only lowercase letters a to z.",
    ],
    tests: [
      {
        args: [
          [
            ["s", "t", "o", "p"],
            ["a", "e", "r", "n"],
            ["l", "i", "d", "e"],
          ],
          "store",
        ],
        expected: true,
        label: "a word that turns two corners",
      },
      {
        args: [
          [
            ["s", "t", "o", "p"],
            ["a", "e", "r", "n"],
            ["l", "i", "d", "e"],
          ],
          "tide",
        ],
        expected: false,
        label: "the letters are there but do not touch",
      },
      {
        args: [
          [
            ["s", "t", "o", "p"],
            ["a", "e", "r", "n"],
            ["l", "i", "d", "e"],
          ],
          "toot",
        ],
        expected: false,
        label: "a word that needs one cell twice",
      },
      {
        args: [
          [
            ["p", "l", "a", "n", "k"],
            ["r", "o", "u", "t", "e"],
            ["p", "l", "a", "n", "e"],
            ["s", "t", "a", "r", "t"],
          ],
          "planet",
        ],
        expected: true,
        label: "the first p leads nowhere, a later one works",
        hidden: true,
      },
      {
        args: [
          [
            ["r", "a", "c"],
            ["w", "t", "e"],
            ["m", "o", "s"],
          ],
          "racecar",
        ],
        expected: false,
        label: "a word that doubles back over its own cells",
        hidden: true,
      },
      {
        args: [
          [
            ["b", "a", "b", "a"],
            ["b", "a", "a", "b"],
            ["a", "a", "b", "a"],
          ],
          "aababb",
        ],
        expected: true,
        label: "a wrong turn crosses cells the real path needs",
        hidden: true,
      },
      { args: [[["k"]], "k"], expected: true, label: "a one-cell board", hidden: true },
      {
        argsPy: "([['a'] * 6 for _ in range(6)], 'a' * 10 + 'b')",
        expected: false,
        label: "every cell an a; the word ends in b",
        hidden: true,
      },
      {
        argsPy: "([['a'] * 6 for _ in range(6)], 'b' + 'a' * 17)",
        expected: false,
        label: "every cell an a; the word starts with b",
        hidden: true,
      },
      {
        argsPy: "([['a'] * 6 for _ in range(6)], 'a' * 18)",
        expected: true,
        label: "an 18-letter word on a board of a's",
        hidden: true,
      },
    ],
    parSeconds: 900,
    pattern: "backtracking",
    hints: {
      nudge:
        "Try each cell as a starting point and follow the word one letter at a time. What should happen the moment the next letter does not match, and what must happen to the cells of a path you give up on?",
      blueprint: [
        "Write a helper that answers one question: starting at cell (r, c), can the word be traced from its letter at position k to the end?",
        "In the helper, return False at once if the cell is off the board, already used on this path, or holds a different letter from word[k].",
        "If k is the last position in the word, return True: every letter has been matched.",
        "Otherwise mark the cell as used (overwriting it with a placeholder works), then ask the helper about each of the four neighbors with k + 1. Stop at the first one that says True.",
        "Before returning, put the cell's letter back, whatever the answer was. Other paths may need that cell.",
        "Call the helper from every cell with k = 0, and return True as soon as one call succeeds.",
      ],
    },
    debrief: {
      summary:
        "Each call checks one letter, so a path is dropped the moment it stops matching, and the search only branches while the word still fits. Marking a cell while it is on the path enforces the no-reuse rule, and restoring it on the way back keeps it free for every other path. Returning at the first success means a word that is there is usually found long before the whole board is explored.",
      time: "O(rows * cols * 3^L) in the worst case, for a word of length L",
      space: "O(L) for the path and the recursion",
      interviewTip:
        "Name the three ways a step fails: off the board, already used, wrong letter. Say that each cell is restored on the way back. Interviewers like to hear the worst case too, a board of one repeated letter, and a cheap first check: if the board has fewer of some letter than the word needs, return False before searching.",
    },
    demo: () => {
      const film = new Film();
      const board = [
        ["s", "t", "o", "p"],
        ["a", "e", "r", "n"],
        ["l", "i", "d", "e"],
      ];
      const view = (tones: Record<string, Tone> = {}) => grid(board, { label: "board", tones });
      const where = (ch: string) => board.flatMap((row, r) => row.flatMap((x, c) => (x === ch ? [[r, c] as [number, number]] : [])));
      const answer = (word: string) => {
        const yes = findPath(board, word) !== null;
        return text("answer", yes ? "True" : "False", yes ? "good" : "hot");
      };
      film.add(
        "You get a grid of letters and a word. Can the word be traced through the grid, one cell per letter, each cell touching the one before it?",
        view(),
        text("word", "store"),
      );
      film.add(
        `"store" can. Each step goes to a cell that touches the last one on a side: up, down, left or right, never diagonally. The answer is True.`,
        view(mark(findPath(board, "store") ?? [], "good")),
        text("word", "store"),
        answer("store"),
      );
      film.add(
        `"steal" can too. The path may turn in any direction, as long as every step is to a side neighbor.`,
        view(mark(findPath(board, "steal") ?? [], "good")),
        text("word", "steal"),
        answer("steal"),
      );
      film.add(
        `Every letter of "tide" is in the grid, but the t and the i are not side by side, so no path can go from one to the other. The answer is False.`,
        view({ ...mark(where("t"), "hot"), ...mark(where("i"), "hot") }),
        text("word", "tide"),
        answer("tide"),
      );
      film.add(
        `"toot" would need the grid's only o twice. A cell can be used once per word, so the answer is False.`,
        view({ ...mark(where("t"), "cool"), ...mark(where("o"), "hot") }),
        text("word", "toot"),
        answer("toot"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const board = [
        ["b", "e", "a", "r"],
        ["e", "a", "k", "s"],
        ["l", "m", "o", "t"],
      ];
      const word = "bear";
      const rows = board.length;
      const cols = board[0].length;
      const path: [number, number][] = [];
      let undone: string[] = []; // letters unmarked since the last frame
      const view = (t: Record<string, Tone>) => grid(board, { label: "board", tones: t });
      const matched = (k: number, t?: Tone) => text("matched so far", k > 0 ? word.slice(0, k) : "nothing yet", t);
      film.add(
        "Try each cell as a start. On a cell that matches the next letter, mark it used and look among its four neighbors for the letter after. Neighbors are tried down, up, right, then left.",
        view({}),
        text("word", word),
        matched(0),
      );
      const trace = (r: number, c: number, k: number, how: string): boolean => {
        if (undone.length) {
          const [lr, lc] = path[path.length - 1] ?? [0, 0];
          film.add(
            `Undo: unmark ${listOf(undone.map((ch) => `the ${ch}`))}. ${path.length ? `Back at the ${board[lr][lc]}, try its next neighbor.` : "Try the next starting cell."}`,
            view(mark(path, "cool")),
            text("word", word),
            matched(path.length),
          );
          undone = [];
        }
        path.push([r, c]);
        const last = k === word.length - 1;
        const nexts = last
          ? []
          : STEPS.map(([dr, dc, name]) => [r + dr, c + dc, name] as const).filter(
              ([nr, nc]) => nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc] === word[k + 1] && !path.some(([pr, pc]) => pr === nr && pc === nc),
            );
        const stuck = !last && nexts.length === 0;
        let note: string;
        if (last) note = `${how} ${board[r][c]}. That is the last letter, so the word is in the grid. Stop searching and return True.`;
        else if (stuck) note = `${how} ${board[r][c]}. The next letter is ${word[k + 1]}, but no unused neighbor holds one. Dead end.`;
        else note = `${how} ${board[r][c]} and mark it used. Next, look for ${aLetter(word[k + 1])} beside it.`;
        film.add(
          note,
          view({ ...mark(path.slice(0, -1), last ? "good" : "cool"), [`${r},${c}`]: last ? "good" : stuck ? "hot" : "lit" }),
          text("word", word),
          matched(k + 1, last ? "good" : undefined),
        );
        if (last) return true;
        for (const [nr, nc, name] of nexts) {
          if (trace(nr, nc, k + 1, `Step ${name} to the`)) return true;
        }
        path.pop();
        undone.push(board[r][c]);
        return false;
      };
      let found = false;
      for (let r = 0; r < rows && !found; r++) {
        for (let c = 0; c < cols && !found; c++) {
          if (board[r][c] === word[0]) found = trace(r, c, 0, "Start at the");
        }
      }
      film.add(
        `The answer is ${found ? "True" : "False"}. Each dead end was dropped as soon as a letter failed to match, and each cell was unmarked on the way back, so a later path could use it again.`,
        view(mark(path, found ? "good" : "dim")),
        text("word", word),
        text("answer", found ? "True" : "False", found ? "good" : "hot"),
      );
      return film.frames;
    },
  },

  {
    id: "sudoku-solver",
    tier: 5,
    table: "backtracking",
    prep: ["recursion", "grids", "sets"],
    title: "Sudoku Solver",
    blurb: "Fill in a sudoku that has exactly one solution.",
    fn: "solve_sudoku",
    starter: `def solve_sudoku(board):
    # Return the completed 9 by 9 grid, with every 0 replaced by a digit from 1 to 9.
    pass
`,
    statement: `You get a sudoku puzzle, \`board\`: a list of 9 rows, each a list of 9 whole numbers. A number from 1 to 9 is a given digit, and \`0\` marks an empty cell. Fill every empty cell with a digit from 1 to 9 so that:

- every row holds each digit from 1 to 9 exactly once,
- every column holds each digit from 1 to 9 exactly once, and
- every 3 by 3 box holds each digit from 1 to 9 exactly once. The nine boxes come from splitting both the rows and the columns into the groups 0 to 2, 3 to 5 and 6 to 8.

Every puzzle has **exactly one** solution. Return the completed grid as a list of 9 lists. You may fill in \`board\` itself and return it, or return a new grid. The given digits never change, and a grid with no empty cells comes back as it is.

Some puzzles give as few as 21 digits, and some are built so that filling the empty cells strictly in reading order, left to right and top to bottom, takes far too long.`,
    examples: [
      {
        call: `solve_sudoku(${pyGrid(SUDOKU_ONE_GAP)})`,
        result: pyGrid(SUDOKU_ONE_GAP_SOLVED),
        why: "Only row 4, column 6 is empty, and 1 is the one digit row 4 is missing.",
      },
      {
        call: `solve_sudoku(${pyGrid(SUDOKU_EASY)})`,
        result: pyGrid(SUDOKU_EASY_SOLVED),
        why: "Every 0 is filled, and each row, column and 3 by 3 box now holds 1 to 9 once.",
      },
    ],
    constraints: [
      "board is 9 lists of 9 whole numbers, each from 0 to 9.",
      "The given digits never break a rule, and the puzzle has exactly one solution.",
      "At least 21 cells are given.",
    ],
    tests: [
      { args: [SUDOKU_ONE_GAP], expected: SUDOKU_ONE_GAP_SOLVED, label: "one empty cell" },
      { args: [SUDOKU_EASY], expected: SUDOKU_EASY_SOLVED, label: "32 given digits" },
      {
        args: [
          [
            [0, 0, 8, 0, 0, 2, 0, 0, 0],
            [0, 7, 0, 0, 0, 0, 0, 8, 6],
            [2, 0, 0, 0, 0, 6, 4, 5, 0],
            [0, 0, 0, 9, 0, 7, 1, 0, 2],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 5, 9, 4],
            [0, 1, 3, 8, 0, 9, 0, 0, 0],
            [7, 0, 0, 1, 0, 0, 9, 0, 0],
            [4, 0, 6, 0, 0, 0, 3, 0, 0],
          ],
        ],
        expected: [
          [6, 5, 8, 4, 9, 2, 7, 3, 1],
          [9, 7, 4, 3, 5, 1, 2, 8, 6],
          [2, 3, 1, 7, 8, 6, 4, 5, 9],
          [8, 4, 5, 9, 3, 7, 1, 6, 2],
          [1, 6, 9, 5, 2, 4, 8, 7, 3],
          [3, 2, 7, 6, 1, 8, 5, 9, 4],
          [5, 1, 3, 8, 4, 9, 6, 2, 7],
          [7, 8, 2, 1, 6, 3, 9, 4, 5],
          [4, 9, 6, 2, 7, 5, 3, 1, 8],
        ],
        label: "26 given digits and an empty row",
      },
      {
        args: [
          [
            [4, 5, 9, 8, 3, 1, 7, 6, 2],
            [2, 6, 3, 7, 5, 9, 4, 8, 1],
            [8, 7, 1, 4, 6, 2, 3, 9, 5],
            [3, 8, 4, 9, 2, 6, 1, 5, 7],
            [7, 9, 6, 1, 4, 5, 8, 2, 3],
            [5, 1, 2, 3, 8, 7, 6, 4, 9],
            [9, 2, 8, 6, 7, 3, 5, 1, 4],
            [1, 4, 7, 5, 9, 8, 2, 3, 6],
            [6, 3, 5, 2, 1, 4, 9, 7, 8],
          ],
        ],
        expected: [
          [4, 5, 9, 8, 3, 1, 7, 6, 2],
          [2, 6, 3, 7, 5, 9, 4, 8, 1],
          [8, 7, 1, 4, 6, 2, 3, 9, 5],
          [3, 8, 4, 9, 2, 6, 1, 5, 7],
          [7, 9, 6, 1, 4, 5, 8, 2, 3],
          [5, 1, 2, 3, 8, 7, 6, 4, 9],
          [9, 2, 8, 6, 7, 3, 5, 1, 4],
          [1, 4, 7, 5, 9, 8, 2, 3, 6],
          [6, 3, 5, 2, 1, 4, 9, 7, 8],
        ],
        label: "a grid that is already complete",
        hidden: true,
      },
      {
        args: [
          [
            [6, 3, 0, 1, 9, 8, 5, 2, 4],
            [2, 1, 0, 6, 3, 5, 9, 8, 7],
            [9, 5, 0, 4, 7, 2, 6, 1, 3],
            [4, 2, 0, 9, 8, 6, 3, 7, 1],
            [1, 9, 0, 7, 4, 3, 2, 5, 8],
            [8, 7, 0, 2, 5, 1, 4, 9, 6],
            [3, 4, 0, 8, 2, 9, 7, 6, 5],
            [0, 0, 0, 0, 0, 0, 0, 0, 0],
            [7, 6, 0, 5, 1, 4, 8, 3, 2],
          ],
        ],
        expected: [
          [6, 3, 7, 1, 9, 8, 5, 2, 4],
          [2, 1, 4, 6, 3, 5, 9, 8, 7],
          [9, 5, 8, 4, 7, 2, 6, 1, 3],
          [4, 2, 5, 9, 8, 6, 3, 7, 1],
          [1, 9, 6, 7, 4, 3, 2, 5, 8],
          [8, 7, 3, 2, 5, 1, 4, 9, 6],
          [3, 4, 1, 8, 2, 9, 7, 6, 5],
          [5, 8, 2, 3, 6, 7, 1, 4, 9],
          [7, 6, 9, 5, 1, 4, 8, 3, 2],
        ],
        label: "a whole row and a whole column empty",
        hidden: true,
      },
      {
        args: [
          [
            [2, 0, 0, 0, 0, 0, 1, 0, 0],
            [0, 0, 0, 3, 0, 0, 0, 0, 0],
            [0, 0, 3, 0, 4, 9, 0, 0, 8],
            [0, 2, 0, 0, 0, 0, 7, 0, 0],
            [0, 0, 0, 0, 0, 0, 2, 5, 0],
            [0, 4, 0, 0, 7, 0, 0, 0, 1],
            [8, 0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 9, 0, 0, 0, 6, 7, 4],
            [0, 0, 6, 0, 0, 0, 0, 0, 9],
          ],
        ],
        expected: [
          [2, 9, 4, 5, 6, 8, 1, 3, 7],
          [5, 6, 8, 3, 1, 7, 4, 9, 2],
          [7, 1, 3, 2, 4, 9, 5, 6, 8],
          [6, 2, 1, 9, 8, 5, 7, 4, 3],
          [9, 8, 7, 1, 3, 4, 2, 5, 6],
          [3, 4, 5, 6, 7, 2, 9, 8, 1],
          [8, 7, 2, 4, 9, 6, 3, 1, 5],
          [1, 5, 9, 8, 2, 3, 6, 7, 4],
          [4, 3, 6, 7, 5, 1, 8, 2, 9],
        ],
        label: "only 21 given digits",
        hidden: true,
      },
      {
        args: [
          [
            [0, 8, 0, 0, 5, 0, 0, 0, 0],
            [0, 0, 4, 0, 0, 0, 6, 0, 0],
            [2, 3, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 2, 0, 0, 0, 0, 0],
            [0, 0, 0, 1, 0, 0, 0, 5, 0],
            [0, 4, 0, 0, 0, 0, 2, 7, 8],
            [0, 9, 0, 3, 7, 0, 0, 0, 0],
            [7, 0, 0, 9, 0, 0, 1, 0, 0],
            [0, 0, 1, 0, 2, 8, 5, 0, 0],
          ],
        ],
        expected: [
          [9, 8, 7, 6, 5, 4, 3, 2, 1],
          [5, 1, 4, 7, 3, 2, 6, 8, 9],
          [2, 3, 6, 8, 1, 9, 7, 4, 5],
          [6, 5, 9, 2, 8, 7, 4, 1, 3],
          [8, 7, 2, 1, 4, 3, 9, 5, 6],
          [1, 4, 3, 5, 9, 6, 2, 7, 8],
          [4, 9, 5, 3, 7, 1, 8, 6, 2],
          [7, 2, 8, 9, 6, 5, 1, 3, 4],
          [3, 6, 1, 4, 2, 8, 5, 9, 7],
        ],
        label: "a hard puzzle with a sparse top row",
        hidden: true,
      },
      {
        args: [
          [
            [0, 0, 7, 0, 0, 0, 0, 0, 0],
            [0, 5, 0, 3, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 1, 9, 0, 0, 5],
            [0, 0, 6, 0, 8, 0, 0, 0, 0],
            [0, 2, 0, 0, 0, 0, 1, 0, 8],
            [3, 0, 0, 5, 4, 0, 6, 0, 0],
            [0, 0, 1, 0, 0, 0, 0, 0, 7],
            [8, 0, 0, 0, 2, 0, 5, 0, 0],
            [0, 0, 3, 0, 0, 7, 0, 9, 2],
          ],
        ],
        expected: [
          [9, 8, 7, 6, 5, 4, 3, 2, 1],
          [1, 5, 2, 3, 7, 8, 9, 6, 4],
          [6, 3, 4, 2, 1, 9, 7, 8, 5],
          [4, 9, 6, 7, 8, 1, 2, 5, 3],
          [7, 2, 5, 9, 3, 6, 1, 4, 8],
          [3, 1, 8, 5, 4, 2, 6, 7, 9],
          [2, 6, 1, 8, 9, 5, 4, 3, 7],
          [8, 7, 9, 4, 2, 3, 5, 1, 6],
          [5, 4, 3, 1, 6, 7, 8, 9, 2],
        ],
        label: "a second hard puzzle with a sparse top row",
        hidden: true,
      },
    ],
    parSeconds: 1320,
    pattern: "backtracking",
    hints: {
      nudge:
        "Which empty cell is the best one to fill next? A cell where nine digits might fit and a cell where only one fits are not equally good places to make a choice.",
      blueprint: [
        "Make three lists of nine sets: the digits already used in each row, in each column and in each box. A cell's box number is (row // 3) * 3 + column // 3. Fill the sets from the givens and list the empty cells.",
        "Write a helper that returns True once the grid is complete. If no empty cells are left, return True.",
        "Otherwise work out each empty cell's options: the digits 1 to 9 missing from its row set, column set and box set. Pick the cell with the fewest. If it has none, return False, because an earlier choice was wrong.",
        "For each option of that cell: write the digit in, add it to the three sets, and call the helper. If the call returns True, return True.",
        "If not, take the digit back out of the three sets and try the next option. When every option has failed, empty the cell again and return False.",
        "Call the helper once and return the board.",
      ],
    },
    debrief: {
      summary:
        "The sets answer whether a digit fits with three lookups and no scanning. Choosing the cell with the fewest options means most turns have only one choice, and a wrong guess shows up within a few moves as a cell with no options at all. Filling cells in reading order instead lets a wrong digit near the top survive for a long time: on the two hard tests it tries millions of placements before it finds the answer.",
      time: "Exponential in the worst case; fewest options first keeps these puzzles to a few hundred steps",
      space: "O(81) for the sets, the board and the recursion",
      interviewTip:
        "Name your state first: one set per row, column and box, which makes the safety check constant time. Then say why you pick the most constrained cell instead of the next one in reading order. If there is time, mention filling every one-option cell before guessing: it is the same idea pushed one step further.",
    },
    demo: () => {
      const film = new Film();
      const puzzle = SUDOKU_EASY;
      const solved = solveGrid(puzzle);
      const labels = span(0, 8);
      const view = (g: number[][], tones: Record<string, Tone> = {}) =>
        grid(
          g.map((row) => row.map((d) => d || BLANK)),
          { label: "board", rowLabels: labels, colLabels: labels, tones },
        );
      const empty = (g: number[][]) => g.flat().filter((d) => d === 0).length;
      const missing = (have: number[]) => span(1, 9).filter((d) => !have.includes(d));
      film.add(
        "A sudoku puzzle: 9 rows of 9 cells, some with a digit given. A 0 in the input is an empty cell, drawn here as a dot. Every empty cell needs a digit from 1 to 9.",
        view(puzzle),
        text("empty cells", empty(puzzle)),
      );
      const fullest = (lines: number[][]) => lines.reduce((best, line, i) => (line.filter(Boolean).length > lines[best].filter(Boolean).length ? i : best), 0);
      const r = fullest(puzzle);
      const rowHas = puzzle[r].filter(Boolean);
      film.add(
        `Rule one: every row holds each digit from 1 to 9 exactly once. Row ${r} already has ${listOf(rowHas)}, so its empty cells must take ${listOf(missing(rowHas))}.`,
        view(puzzle, mark(labels.map((c) => [r, c] as [number, number]), "lit")),
        text("empty cells", empty(puzzle)),
      );
      const columns = labels.map((c) => puzzle.map((row) => row[c]));
      const c = fullest(columns);
      const colHas = columns[c].filter(Boolean);
      film.add(
        `Rule two: every column holds each digit once. Column ${c} has ${listOf(colHas)}, so its empty cells need ${listOf(missing(colHas))}.`,
        view(puzzle, mark(labels.map((row) => [row, c] as [number, number]), "lit")),
        text("empty cells", empty(puzzle)),
      );
      const boxCells = labels.flatMap((row) => labels.filter((col) => boxOf(row, col) === 6).map((col) => [row, col] as [number, number]));
      const boxHas = boxCells.map(([row, col]) => puzzle[row][col]).filter(Boolean);
      film.add(
        `Rule three: each of the nine 3 by 3 boxes holds each digit once. The bottom-left box, rows 6 to 8 and columns 0 to 2, has ${listOf(boxHas)} and needs ${listOf(missing(boxHas))}.`,
        view(puzzle, mark(boxCells, "lit")),
        text("empty cells", empty(puzzle)),
      );
      const filled = labels.flatMap((row) => labels.filter((col) => puzzle[row][col] === 0).map((col) => [row, col] as [number, number]));
      film.add(
        "Together, the three rules leave exactly one way to fill this grid. Return the whole grid with every empty cell filled in. The given digits stay where they are.",
        view(solved, mark(filled, "good")),
        text("empty cells", empty(solved), "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const b = SUDOKU_XRAY.map((row) => [...row]);
      const labels = span(0, 8);
      const rows = labels.map((r) => new Set(b[r].filter(Boolean)));
      const cols = labels.map((c) => new Set(b.map((row) => row[c]).filter(Boolean)));
      const boxes = labels.map((k) => new Set(b.flatMap((row, r) => row.filter((d, c) => d && boxOf(r, c) === k))));
      const options = (r: number, c: number) => span(1, 9).filter((d) => !rows[r].has(d) && !cols[c].has(d) && !boxes[boxOf(r, c)].has(d));
      const put = (r: number, c: number, d: number) => {
        b[r][c] = d;
        rows[r].add(d);
        cols[c].add(d);
        boxes[boxOf(r, c)].add(d);
      };
      const take = (r: number, c: number, d: number) => {
        b[r][c] = 0;
        rows[r].delete(d);
        cols[c].delete(d);
        boxes[boxOf(r, c)].delete(d);
      };

      // Run the real search once and record every step.
      type Place = { kind: "place"; r: number; c: number; d: number; opts: number[]; undone: boolean };
      type Step = Place | { kind: "dead"; r: number; c: number } | { kind: "undo"; r: number; c: number };
      const steps: Step[] = [];
      const open: Place[] = [];
      const fill = (): boolean => {
        let best: { r: number; c: number; opts: number[] } | null = null;
        for (let r = 0; r < 9; r++) {
          for (let c = 0; c < 9; c++) {
            if (b[r][c] !== 0) continue;
            const opts = options(r, c);
            if (best === null || opts.length < best.opts.length) best = { r, c, opts };
          }
        }
        if (best === null) return true;
        const { r, c, opts } = best;
        if (opts.length === 0) {
          steps.push({ kind: "dead", r, c });
          return false;
        }
        for (const d of opts) {
          put(r, c, d);
          const step: Place = { kind: "place", r, c, d, opts, undone: false };
          steps.push(step);
          open.push(step);
          if (fill()) return true;
          take(r, c, d);
          open.pop()!.undone = true;
          steps.push({ kind: "undo", r, c });
        }
        return false;
      };
      fill();

      // Replay the steps on a fresh copy to draw them.
      const g = SUDOKU_XRAY.map((row) => [...row]);
      const placed: [number, number][] = [];
      const at = (r: number, c: number) => `row ${r}, column ${c}`;
      const view = (tones: Record<string, Tone>) =>
        grid(
          g.map((row) => row.map((d) => d || BLANK)),
          { label: "board", rowLabels: labels, colLabels: labels, tones },
        );
      const emptyCount = () => text("empty cells", g.flat().filter((d) => d === 0).length);
      const digits = (r: number, c: number, opts: number[], chosen: number | null, t: Tone) =>
        cells(span(1, 9), {
          label: `digits for ${at(r, c)}`,
          tones: { ...tone(span(0, 8).filter((i) => !opts.includes(i + 1)), "dim"), ...tone(opts.map((d) => d - 1), "lit"), ...(chosen ? { [chosen - 1]: t } : {}) },
        });
      film.add(
        "Keep a set of the digits used in each row, column and box. Each turn, count the options of every empty cell, using those sets, and work on the cell with the fewest.",
        view({}),
        emptyCount(),
      );
      let guess: Place | null = null;
      let i = 0;
      while (i < steps.length) {
        const step = steps[i];
        if (step.kind === "place" && !step.undone && step.opts.length === 1) {
          // A run of one-option cells that all stay: draw them as one frame.
          const run: Place[] = [];
          while (i < steps.length) {
            const next = steps[i];
            if (next.kind !== "place" || next.undone || next.opts.length !== 1) break;
            run.push(next);
            i++;
          }
          for (const p of run) g[p.r][p.c] = p.d;
          placed.push(...run.map((p) => [p.r, p.c] as [number, number]));
          const solved = g.flat().every((d) => d !== 0);
          film.add(
            `The next ${run.length} turns each find a cell with only one option, so there is nothing to guess. Fill them in.${solved ? " That fills the last empty cell." : ""}`,
            view({ ...mark(placed, "cool"), ...mark(run.map((p) => [p.r, p.c] as [number, number]), "good") }),
            emptyCount(),
          );
          continue;
        }
        i++;
        if (step.kind === "place") {
          g[step.r][step.c] = step.d;
          placed.push([step.r, step.c]);
          let note: string;
          if (step.opts.length > 1 && step.d === step.opts[0]) {
            guess = step;
            note = `Every empty cell has at least two options. The fewest is ${step.opts.length}, at ${at(step.r, step.c)}: ${step.opts.slice(0, -1).join(", ")} or ${step.opts[step.opts.length - 1]}. Guess the first, ${step.d}, and carry on.`;
          } else if (step.opts.length > 1) {
            guess = step;
            note = `Back at ${at(step.r, step.c)}, try its next option, ${step.d}.`;
          } else {
            note = `Now ${at(step.r, step.c)} has only one option left, ${step.d}. Fill it in.`;
          }
          film.add(note, view({ ...mark(placed, "cool"), [`${step.r},${step.c}`]: "lit" }), digits(step.r, step.c, step.opts, step.d, "good"), emptyCount());
        } else if (step.kind === "dead") {
          film.add(
            `${at(step.r, step.c)[0].toUpperCase()}${at(step.r, step.c).slice(1)} has no options at all: its row, column and box already hold every digit. ${guess ? `The guess of ${guess.d} was wrong. ` : ""}Dead end.`,
            view({ ...mark(placed, "cool"), [`${step.r},${step.c}`]: "hot" }),
            digits(step.r, step.c, [], null, "hot"),
            emptyCount(),
          );
        } else {
          let undone = 1;
          g[step.r][step.c] = 0;
          while (i < steps.length && steps[i].kind === "undo") {
            const next = steps[i];
            g[next.r][next.c] = 0;
            undone++;
            i++;
          }
          placed.splice(placed.length - undone, undone);
          film.add(
            `Undo back to the guess: empty the ${undone} cells filled since then, the guess included, and take their digits back out of the sets.`,
            view(mark(placed, "cool")),
            emptyCount(),
          );
        }
      }
      film.add(
        "The grid is full, and every row, column and box holds 1 to 9 once. One wrong guess cost only a few moves, because the cell with the fewest options showed the problem quickly.",
        view(mark(placed, "good")),
        text("answer", "solved", "good"),
      );
      return film.frames;
    },
  },
];
