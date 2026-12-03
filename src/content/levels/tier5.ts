import type { Level } from "../types";
import type { Tone } from "@/lib/viz";
import { Film, bars, cells, chars, dict, grid, text, tone, span } from "@/lib/viz";

/** An empty square on a board, or a table cell that is not filled in yet. */
const BLANK = "·";

/** "a", "a and b", "a, b and c". */
const listOf = (items: (string | number)[]): string =>
  items.length <= 1 ? String(items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);

/** Water standing on each bar, straight from the definition: the lower of the two tallest walls, minus the bar. */
const waterOver = (h: number[]): number[] =>
  h.map((x, i) => Math.min(Math.max(...h.slice(0, i + 1)), Math.max(...h.slice(i))) - x);

/** True if `piece` holds every character of `want`, counting repeats. */
const covers = (piece: string, want: string): boolean => {
  const pool = [...piece];
  for (const ch of want) {
    const at = pool.indexOf(ch);
    if (at < 0) return false;
    pool.splice(at, 1);
  }
  return true;
};

/** Can two queens on these squares attack each other? */
const attacks = (r1: number, c1: number, r2: number, c2: number): boolean =>
  r1 === r2 || c1 === c2 || Math.abs(r1 - r2) === Math.abs(c1 - c2);

/** An n by n board with a Q on each [row, col] given. */
const boardOf = (n: number, queens: [number, number][]): string[][] =>
  Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (queens.some(([qr, qc]) => qr === r && qc === c) ? "Q" : BLANK)));

/**
 * Tier 5: Wizard Mode. The final tier.
 * Each problem has an obvious answer that is far too slow and one sharp idea that fixes it.
 */
export const tier5: Level[] = [
  {
    id: "trapping-rain-water",
    tier: 5,
    title: "Trapping Rain Water",
    blurb: "Count the water caught between the bars.",
    fn: "trap_water",
    starter: `def trap_water(heights):
    # Return how many units of rain water stay trapped between the bars.
    pass
`,
    statement: `\`heights\` is a list of bar heights. The bars stand side by side, each one unit wide, like a row of walls seen from the side.

Rain falls on the whole row and collects in the dips. Water can only stay at a spot if some bar to its left **and** some bar to its right both reach at least that high. Otherwise it runs off toward the open side.

Return the total number of units of water that stay trapped, as an integer. One unit is one square: one bar wide and one unit high.

- An empty list holds no water, so return \`0\`.
- The ground past both ends is open. Water never piles up against the edge of the list.

The big hidden test has 100,000 bars. Scanning left and right from every single bar to find its walls is far too slow for it.`,
    examples: [
      { call: "trap_water([3, 0, 2, 0, 4])", result: "7", why: "3 units, 1 unit and 3 units stand over the three low bars." },
      { call: "trap_water([2, 0, 2])", result: "2" },
      { call: "trap_water([1, 2, 3])", result: "0", why: "Every bar is open on its left, so all the water runs off." },
    ],
    constraints: ["0 <= len(heights) <= 100,000", "0 <= heights[i] <= 10,000", "Return an integer."],
    tests: [
      { args: [[3, 0, 2, 0, 4]], expected: 7, label: "pits between two tall walls" },
      { args: [[2, 0, 2]], expected: 2, label: "a single pit" },
      { args: [[]], expected: 0, label: "no bars at all" },
      { args: [[1, 2, 3, 4, 5]], expected: 0, label: "rising only, nothing is held", hidden: true },
      { args: [[5, 4, 3, 2, 1]], expected: 0, label: "falling only, nothing is held", hidden: true },
      { args: [[3, 3, 1, 1, 3, 3]], expected: 4, label: "flat rims and a flat floor", hidden: true },
      { args: [[2, 0, 5, 1, 0, 3, 0, 1]], expected: 8, label: "a peak in the middle with pools on both sides", hidden: true },
      { args: [[7]], expected: 0, label: "a single bar", hidden: true },
      {
        argsPy: "(lambda r: ([int(r.random() * 10001) for _ in range(100000)],))(__import__('random').Random(7))",
        expected: 500709220,
        label: "100,000 bars, too many to scan from each one",
        hidden: true,
      },
    ],
    parSeconds: 1200,
    pattern: "twopointers",
    hints: {
      nudge:
        "The water over one bar rises to the lower of two walls: the tallest bar on its left and the tallest on its right. Start from both ends at once, because one of the two end bars can always be settled without seeing the middle.",
      blueprint: [
        "Put one pointer on the first bar and one on the last. Keep two numbers: the tallest bar met so far from the left, and the tallest met so far from the right.",
        "Compare the two bars under the pointers and work on the shorter one. The bar at the other end is at least as tall as it and as every bar already passed, so nothing on this side can spill past it.",
        "For that shorter side, update its tallest-so-far with the current bar. Then add tallest-so-far minus the current bar to the total. That is the water standing on this bar.",
        "Move that pointer one step inward and repeat until the two pointers meet.",
        "Return the total. Every bar was visited once and no bar was ever scanned from.",
      ],
    },
    debrief: {
      summary:
        "The water over a bar is the lower of its two best walls, minus the bar itself. Always advancing the shorter end keeps a bar at least as tall waiting at the other end, so the tallest bar met on the short side is the wall that decides. Each bar is settled the moment a pointer reaches it.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "Say the slow version first: for each bar, find the tallest wall on each side. Then offer two lists of running maximums as the first speed-up, and the two pointers as the version that needs no extra memory. Walking through all three in that order shows how you got there.",
    },
    demo: () => {
      const film = new Film();
      const h = [3, 0, 2, 0, 4, 1, 0, 2];
      const last = h.length - 1;
      const water = waterOver(h);
      const dry = h.map(() => 0);
      const peak = h.indexOf(Math.max(...h));
      const leftPool = water.map((w, i) => (i < peak ? w : 0));
      const rightPool = water.map((w, i) => (i > peak ? w : 0));
      const wet = (pool: number[]) => span(0, last).filter((i) => pool[i] > 0);
      const leftParts = leftPool.filter((w) => w > 0);
      const rightParts = rightPool.filter((w) => w > 0);

      film.add(
        "These are the bars, seen from the side. Each one is 1 unit wide, and its number is its height.",
        bars(h, { label: "heights", water: dry }),
        text("water trapped", 0),
      );
      film.add(
        `Rain falls on the whole row. Between the ${h[0]} and the ${h[peak]} it cannot run off, so it rises to height ${h[0]}. Any higher and it would spill over the ${h[0]}.`,
        bars(h, { label: "heights", water: leftPool, tones: { 0: "cool", [peak]: "cool" } }),
        text("water trapped", sum(leftPool)),
      );
      film.add(
        `Count that pool one column at a time: ${leftParts.join(" + ")} = ${sum(leftPool)} units. A low bar under the water takes up room, so less water stands on it.`,
        bars(h, { label: "heights", water: leftPool, tones: { 0: "cool", [peak]: "cool", ...tone(wet(leftPool), "lit") } }),
        text("water trapped", sum(leftPool)),
      );
      film.add(
        `Right of the ${h[peak]}, the far wall is only ${h[last]} high, so this pool stops at height ${h[last]}. It holds ${rightParts.join(" + ")} = ${sum(rightPool)} units.`,
        bars(h, { label: "heights", water, tones: { [peak]: "cool", [last]: "cool", ...tone(wet(rightPool), "lit") } }),
        text("water trapped", sum(water)),
      );
      film.add(
        "The two end bars hold nothing. Water needs a wall on both sides, and each of them has open ground on one side.",
        bars(h, { label: "heights", water, tones: { 0: "dim", [last]: "dim" } }),
        text("water trapped", sum(water)),
      );
      film.add(
        `Add the pools: ${sum(leftPool)} + ${sum(rightPool)} = ${sum(water)} units of water. That total is the answer.`,
        bars(h, { label: "heights", water, tones: tone(wet(water), "good") }),
        text("answer", sum(water), "good"),
      );
      const stairs = [1, 2, 3, 4, 5];
      film.add(
        "A staircase traps nothing. Every step is open on its lower side, so all the water runs off.",
        bars(stairs, { label: "heights", water: waterOver(stairs) }),
        text("answer", sum(waterOver(stairs)), "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const h = [3, 0, 2, 0, 4, 1, 0, 2];
      const water = h.map(() => 0);
      const done: number[] = [];
      let left = 0;
      let right = h.length - 1;
      let leftWall = 0;
      let rightWall = 0;
      let total = 0;
      const view = (extra: Record<number, Tone> = {}) =>
        bars(h, { label: "heights", pointers: { left, right }, water: [...water], tones: { ...tone(done, "dim"), ...extra } });

      film.add(
        "Put a pointer on each end. Remember the tallest bar met so far from each side. Those two numbers are the walls.",
        view(),
        text("left wall", leftWall),
        text("right wall", rightWall),
        text("water", total),
      );
      while (left < right) {
        const fromLeft = h[left] < h[right];
        const i = fromLeft ? left : right;
        const other = fromLeft ? right : left;
        const side = fromLeft ? "left" : "right";
        film.add(
          `The ends are ${h[left]} and ${h[right]}. ${h[left] === h[right] ? "They are level, so settle the right one." : `The ${side} one is shorter, so settle that bar ${done.length === 0 ? "now" : "next"}.`}${done.length === 0 ? " The bar at the other end is tall enough to hold in whatever stands here." : ""}`,
          view({ [i]: "lit", [other]: "cool" }),
          text("left wall", leftWall),
          text("right wall", rightWall),
          text("water", total),
        );
        const wall = Math.max(fromLeft ? leftWall : rightWall, h[i]);
        if (fromLeft) leftWall = wall;
        else rightWall = wall;
        const add = wall - h[i];
        water[i] = add;
        total += add;
        film.add(
          add > 0
            ? `The tallest bar met from the ${side} is ${wall}. This bar is ${h[i]} high, so ${wall} - ${h[i]} = ${add} ${add === 1 ? "unit of water stands" : "units of water stand"} on it. Step the ${side} pointer inward.`
            : `This bar is ${h[i]} high, as tall as anything met from the ${side}. It becomes the ${side} wall and holds no water itself. Step the ${side} pointer inward.`,
          view({ [i]: "good", [other]: "cool" }),
          text("left wall", leftWall, fromLeft ? "lit" : undefined),
          text("right wall", rightWall, fromLeft ? undefined : "lit"),
          text("water", total, add > 0 ? "good" : undefined),
        );
        done.push(i);
        if (fromLeft) left++;
        else right--;
      }
      film.add(
        `The pointers met on the tallest bar, which holds no water. Every other bar was settled exactly once, in a single pass. The total is ${total}.`,
        view({ [left]: "cool" }),
        text("left wall", leftWall),
        text("right wall", rightWall),
        text("water", total, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "edit-distance",
    tier: 5,
    title: "Edit Distance",
    blurb: "Fewest single-letter edits from one word to another.",
    fn: "edit_distance",
    starter: `def edit_distance(a, b):
    # Return the fewest single-character edits that turn a into b.
    pass
`,
    statement: `Return the smallest number of edits needed to turn the string \`a\` into the string \`b\`, as an integer.

One edit is any one of these:

- **Insert** one character anywhere.
- **Delete** one character.
- **Replace** one character with a different one.

Each edit costs 1, whichever kind it is. Characters that already line up cost nothing. Swapping two letters that sit side by side is not an edit of its own, so it costs 2.

If the two strings are already equal, the answer is \`0\`. Either string can be empty.

The big hidden test uses two strings of more than 200 characters each. A function that calls itself for every choice, without remembering answers it has already worked out, will not finish.`,
    examples: [
      { call: `edit_distance("kitten", "sitting")`, result: "3", why: "Replace k with s, replace e with i, insert g at the end." },
      { call: `edit_distance("", "abc")`, result: "3", why: "Three inserts." },
      { call: `edit_distance("planet", "planet")`, result: "0" },
    ],
    constraints: ["0 <= len(a) <= 250", "0 <= len(b) <= 250", "a and b contain lowercase letters only."],
    tests: [
      { args: ["kitten", "sitting"], expected: 3, label: "two replacements and an insert" },
      { args: ["planet", "planet"], expected: 0, label: "identical strings" },
      { args: ["", "abc"], expected: 3, label: "from empty, every edit is an insert" },
      { args: ["", ""], expected: 0, label: "both strings empty", hidden: true },
      { args: ["abc", ""], expected: 3, label: "to empty, every edit is a delete", hidden: true },
      { args: ["abc", "xyz"], expected: 3, label: "no characters in common", hidden: true },
      { args: ["sunday", "saturday"], expected: 3, label: "different lengths", hidden: true },
      { args: ["ab", "ba"], expected: 2, label: "a swap costs two edits", hidden: true },
      {
        argsPy:
          "(lambda r: (''.join('abcd'[int(r.random() * 4)] for _ in range(200)), ''.join('abcd'[int(r.random() * 4)] for _ in range(220))))(__import__('random').Random(7))",
        expected: 113,
        label: "two long strings, hopeless without remembering answers",
        hidden: true,
      },
    ],
    parSeconds: 1320,
    pattern: "dp",
    hints: {
      nudge:
        "Look only at the last character of each string: it either matches for free or is handled by one of the three edits, and every choice leaves a smaller version of the same question. Those smaller questions repeat constantly, so write each answer down once.",
      blueprint: [
        "Make a table with one row for each prefix of a, including the empty prefix, and one column for each prefix of b. A cell holds the fewest edits to turn that prefix of a into that prefix of b.",
        "Fill the top row with 0, 1, 2 and so on: turning nothing into j characters takes j inserts. Fill the first column the same way: turning i characters into nothing takes i deletes.",
        "Fill the rest row by row. If the two characters this cell stands for are the same, copy the value from the cell diagonally up and to the left.",
        "If they differ, take the smallest of three neighbours and add 1: the diagonal cell is a replace, the cell above is a delete, the cell to the left is an insert.",
        "The bottom-right cell covers both whole strings. Return it.",
      ],
    },
    debrief: {
      summary:
        "Each cell answers one small question, and it only needs three cells that are already filled in. Plain recursion asks those same small questions again and again, an exponential number of times. The table asks each one exactly once.",
      time: "O(m * n) for strings of length m and n",
      space: "O(m * n), or O(n) if you keep only the previous row",
      interviewTip:
        "Before you code, say in one full sentence what a single cell means, and draw the table for two three-letter words. Most bugs here are off-by-one mix-ups between a cell's position and the character it stands for, and the drawing catches them.",
    },
    demo: () => {
      const film = new Film();
      const a = "kitten";
      const b = "sitting";
      const word = [...a];
      const goal = (tones: Record<number, Tone> = {}) => chars(b, { label: "b, the goal", tones });
      const lined = span(0, a.length - 1).filter((i) => a[i] === b[i]);

      film.add(
        "Turn the top word into the bottom word. You may insert, delete or replace one character at a time, and each of those costs 1.",
        chars(a, { label: "a" }),
        goal(),
        text("edits used", 0),
      );
      film.add(
        `${lined.length} letters already line up: ${listOf(lined.map((i) => a[i]))}. They cost nothing. Only the others need work.`,
        chars(a, { label: "a", tones: tone(lined, "good") }),
        goal(tone(lined, "good")),
        text("edits used", 0),
      );
      const edits: { kind: "replace" | "insert"; at: number; ch: string }[] = [
        { kind: "replace", at: 0, ch: "s" },
        { kind: "replace", at: 4, ch: "i" },
        { kind: "insert", at: 6, ch: "g" },
      ];
      edits.forEach((edit, n) => {
        const old = word[edit.at];
        if (edit.kind === "replace") word[edit.at] = edit.ch;
        else word.splice(edit.at, 0, edit.ch);
        film.add(
          edit.kind === "replace" ? `Edit ${n + 1}: replace "${old}" with "${edit.ch}".` : `Edit ${n + 1}: insert "${edit.ch}" at the end.`,
          cells(word, { label: "a", tones: { [edit.at]: "lit" } }),
          goal({ [edit.at]: "cool" }),
          text("edits used", n + 1),
        );
      });
      const matched = word.join("") === b;
      film.add(
        `The words match after ${edits.length} edits, and no shorter list of edits can do it. The answer is ${edits.length}.`,
        cells(word, { label: "a", tones: matched ? tone(span(0, word.length - 1), "good") : {} }),
        goal(tone(span(0, b.length - 1), "good")),
        text("answer", edits.length, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const a = "ramp";
      const b = "lamps";
      const table: (string | number)[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(BLANK));
      const at = (i: number, j: number) => table[i][j] as number;
      const view = (tones: Record<string, Tone> = {}) =>
        grid(table, {
          label: `edits to turn the start of "${a}" (rows) into the start of "${b}" (columns)`,
          rowLabels: ['""', ...a],
          colLabels: ['""', ...b],
          tones,
        });

      film.add(
        `Build a table where each cell answers one small question. The cell in row ${a[2]}, column ${b[1]} will hold the fewest edits that turn "${a.slice(0, 3)}" into "${b.slice(0, 2)}".`,
        view({ "3,2": "lit" }),
        text("fewest edits", "?"),
      );
      for (let j = 0; j <= b.length; j++) table[0][j] = j;
      film.add(
        `Top row: starting from nothing, the only way to reach a word is to insert its letters. So the row reads ${listOf(table[0])}.`,
        view(Object.fromEntries(span(0, b.length).map((j) => [`0,${j}`, "lit" as Tone]))),
        text("fewest edits", "?"),
      );
      for (let i = 0; i <= a.length; i++) table[i][0] = i;
      film.add(
        `First column: ending with nothing means deleting every letter. So it reads ${listOf(span(0, a.length))} going down.`,
        view(Object.fromEntries(span(0, a.length).map((i) => [`${i},0`, "lit" as Tone]))),
        text("fewest edits", "?"),
      );
      for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
          const ca = a[i - 1];
          const cb = b[j - 1];
          const diag = at(i - 1, j - 1);
          const up = at(i - 1, j);
          const side = at(i, j - 1);
          const same = ca === cb;
          const value = same ? diag : 1 + Math.min(diag, up, side);
          table[i][j] = value;
          const from = `"${a.slice(0, i)}" into "${b.slice(0, j)}"`;
          film.add(
            same
              ? `${from}: both end in ${ca}, so that letter is free. Copy the diagonal cell: ${value}.`
              : `${from}: ${ca} and ${cb} differ. Diagonal + 1 is a replace (${diag + 1}), above + 1 is a delete (${up + 1}), left + 1 is an insert (${side + 1}). Keep the smallest: ${value}.`,
            view(
              same
                ? { [`${i - 1},${j - 1}`]: "cool", [`${i},${j}`]: "lit" }
                : { [`${i - 1},${j - 1}`]: "cool", [`${i - 1},${j}`]: "cool", [`${i},${j - 1}`]: "cool", [`${i},${j}`]: "lit" },
            ),
            text("fewest edits", `${from}: ${value}`, "lit"),
          );
        }
      }
      const answer = at(a.length, b.length);
      film.add(
        `The bottom-right cell covers both whole words. "${a}" becomes "${b}" in ${answer} edits: replace r with l, then insert s at the end.`,
        view({ [`${a.length},${b.length}`]: "good" }),
        text("fewest edits", `"${a}" into "${b}": ${answer}`, "good"),
      );
      film.add(
        `This table has ${(a.length + 1) * (b.length + 1)} cells, and each was filled once from cells already done. Two 200-letter strings need about 40,000 cells, which is quick. Without the table the same questions never stop repeating.`,
        view({ [`${a.length},${b.length}`]: "good" }),
        text("fewest edits", `"${a}" into "${b}": ${answer}`, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "sliding-window-maximum",
    tier: 5,
    title: "Sliding Window Maximum",
    blurb: "The largest value in every window of k.",
    fn: "sliding_max",
    starter: `def sliding_max(nums, k):
    # Return a list with the largest value in each window of k numbers in a row.
    pass
`,
    statement: `A window is \`k\` numbers in a row from the list \`nums\`. The first window covers positions 0 through \`k - 1\`. It then slides one position to the right at a time until its right edge reaches the end of the list.

Return a list with the largest value in each window, in the order the windows appear, left to right.

- A list of \`n\` numbers has \`n - k + 1\` windows, so that is the length of your answer.
- When \`k\` is 1, every window is a single number and the answer is a copy of the list.
- When \`k\` equals the length of the list, there is one window and the answer has one value.

The big hidden test slides a window of 75,000 across 150,000 numbers. Finding each window's largest value from scratch is far too slow for it.`,
    examples: [
      {
        call: "sliding_max([4, 2, 7, 1, 5, 3], 3)",
        result: "[7, 7, 7, 5]",
        why: "The windows are [4, 2, 7], [2, 7, 1], [7, 1, 5] and [1, 5, 3].",
      },
      { call: "sliding_max([5, 1, 4], 1)", result: "[5, 1, 4]" },
      { call: "sliding_max([2, 9, 4, 6], 4)", result: "[9]" },
    ],
    constraints: ["1 <= k <= len(nums) <= 150,000", "-1,000,000 <= nums[i] <= 1,000,000"],
    tests: [
      { args: [[4, 2, 7, 1, 5, 3], 3], expected: [7, 7, 7, 5], label: "a mixed list" },
      { args: [[5, 1, 4], 1], expected: [5, 1, 4], label: "k = 1 gives the list itself" },
      { args: [[2, 9, 4, 6], 4], expected: [9], label: "one window covering everything" },
      { args: [[4, 4, 1, 4, 2, 2], 2], expected: [4, 4, 4, 4, 2], label: "duplicates of the largest value", hidden: true },
      { args: [[9, 7, 5, 3, 1], 2], expected: [9, 7, 5, 3], label: "a falling list", hidden: true },
      { args: [[1, 3, 5, 7, 9], 3], expected: [5, 7, 9], label: "a rising list", hidden: true },
      { args: [[-4, -9, -2, -7, -8], 2], expected: [-4, -2, -2, -7], label: "all negative numbers", hidden: true },
      { args: [[6], 1], expected: [6], label: "a single number", hidden: true },
      {
        // Falls overall, with a dip at every third position, so the largest value leaves the window on almost every step.
        argsPy: "([150000 - i - (5 if i % 3 == 0 else 0) for i in range(150000)], 75000)",
        expectedPy: "[150000 - i - (1 if i % 3 == 0 else 0) for i in range(75001)]",
        label: "150,000 numbers and a huge window, too slow to rescan",
        hidden: true,
      },
    ],
    parSeconds: 1200,
    pattern: "heap",
    hints: {
      nudge:
        "When a new number enters the window, every smaller number already inside is finished: it will leave sooner, and it can never be the largest again. Keep only the numbers that still have a chance.",
      blueprint: [
        "Keep a double-ended queue (collections.deque) of positions, not values. Hold it so the values at those positions always run from largest at the front to smallest at the back.",
        "For each new position, pop from the back while the value there is less than or equal to the new value. Those numbers are older and no bigger, so they can never win again. Then add the new position at the back.",
        "If the position at the front has slid out of the window, meaning it is k or more steps behind, pop it from the front.",
        "Once the first full window has formed, the value at the front of the queue is that window's largest. Add it to the answer.",
        "Every position joins the queue once and leaves at most once, so the whole job is a single pass.",
      ],
    },
    debrief: {
      summary:
        "The queue holds only numbers that could still be a maximum, in falling order, so the front is always the answer for the current window. A number is thrown out the moment something newer and at least as big arrives, which is why no window is ever scanned twice.",
      time: "O(n)",
      space: "O(k)",
      interviewTip:
        "Store positions in the queue, not values. You need the position to tell when the front has left the window, and you can always look the value up. If asked for another way, a max-heap of (value, position) pairs that ignores stale entries at the top also works, in O(n log n).",
    },
    demo: () => {
      const film = new Film();
      const nums = [4, 2, 7, 1, 5, 3, 6];
      const k = 3;
      const count = nums.length - k + 1;
      const answer: (string | number)[] = Array(count).fill("?");

      film.add(
        `A window is ${k} numbers in a row. It starts at the left edge and slides one step at a time. The job is to report the largest number in every window.`,
        cells(nums, { label: "nums", index: true, tones: tone(span(0, k - 1), "cool") }),
        cells(answer, { label: "answer" }),
      );
      for (let start = 0; start < count; start++) {
        const win = nums.slice(start, start + k);
        const best = Math.max(...win);
        answer[start] = best;
        film.add(
          `Window ${start + 1} holds ${listOf(win)}. Its largest is ${best}.`,
          cells(nums, { label: "nums", index: true, tones: { ...tone(span(start, start + k - 1), "cool"), [start + win.indexOf(best)]: "good" } }),
          cells(answer, { label: "answer", tones: { [start]: "good" } }),
        );
      }
      film.add(
        `${nums.length} numbers and a window of ${k} make ${count} windows, so the answer has ${count} values.`,
        cells(nums, { label: "nums", index: true }),
        cells(answer, { label: "answer", tones: tone(span(0, count - 1), "good") }),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [5, 3, 4, 1, 2, 6, 2];
      const k = 3;
      const count = nums.length - k + 1;
      const answer: (string | number)[] = Array(count).fill("?");
      const queue: number[] = []; // positions, with the largest value at the front
      const numsRow = (i: number, extra: Record<number, Tone> = {}) =>
        cells(nums, {
          label: "nums",
          index: true,
          pointers: { i },
          tones: { ...tone(span(Math.max(0, i - k + 1), i), "cool"), [i]: "lit", ...extra },
        });
      const queueRow = (tones: Record<number, Tone> = {}) =>
        cells(queue.length ? queue.map((p) => nums[p]) : ["empty"], { label: "candidates (front on the left)", tones });
      const answerRow = (tones: Record<number, Tone> = {}) => cells(answer, { label: "answer", tones });

      film.add(
        "Keep a short queue of candidates: numbers in the window that could still be the largest at some point. The front of the queue will always be the largest right now.",
        cells(nums, { label: "nums", index: true }),
        queueRow({ 0: "dim" }),
        answerRow(),
      );
      for (let i = 0; i < nums.length; i++) {
        const value = nums[i];
        const beaten: number[] = []; // places in the queue, counted from the front
        for (let q = queue.length - 1; q >= 0 && nums[queue[q]] <= value; q--) beaten.unshift(q);
        if (beaten.length > 0) {
          const losers = beaten.map((q) => nums[queue[q]]);
          film.add(
            `${value} arrives. The ${listOf(losers)} at the back ${losers.length === 1 ? "is older and no bigger, so it" : "are older and no bigger, so they"} can never be the largest again. Throw ${losers.length === 1 ? "it" : "them"} out.`,
            numsRow(i),
            queueRow(tone(beaten, "hot")),
            answerRow(),
          );
          queue.splice(beaten[0], beaten.length);
          queue.push(i);
        } else {
          const ahead = queue.length > 0 ? nums[queue[queue.length - 1]] : null;
          queue.push(i);
          film.add(
            ahead === null
              ? `${value} arrives and joins the empty queue.`
              : `${value} arrives. It is smaller than the ${ahead} at the back, so it lines up behind it. It could still be the largest later, once the bigger numbers have slid out.`,
            numsRow(i),
            queueRow({ [queue.length - 1]: "lit" }),
            answerRow(),
          );
        }
        if (queue[0] <= i - k) {
          film.add(
            `The ${nums[queue[0]]} at the front sits at position ${queue[0]}, but the window now starts at position ${i - k + 1}. It has slid out, so drop it from the front.`,
            numsRow(i, { [queue[0]]: "hot" }),
            queueRow({ 0: "hot" }),
            answerRow(),
          );
          queue.shift();
        }
        const joined = beaten.length > 0 ? `${value} joins the back. ` : "";
        if (i >= k - 1) {
          const slot = i - k + 1;
          answer[slot] = nums[queue[0]];
          film.add(
            `${joined}The front of the queue, ${nums[queue[0]]}, is the largest number in this window. Write it down.`,
            numsRow(i, { [queue[0]]: "good" }),
            queueRow({ 0: "good" }),
            answerRow({ [slot]: "good" }),
          );
        } else if (joined) {
          film.add(`${joined}The window is not full yet, so there is nothing to write down.`, numsRow(i), queueRow({ [queue.length - 1]: "lit" }), answerRow());
        }
      }
      film.add(
        "Every number joined the queue once and left it at most once. That is why one pass is enough, however wide the window is.",
        cells(nums, { label: "nums", index: true }),
        queueRow(),
        answerRow(tone(span(0, count - 1), "good")),
      );
      return film.frames;
    },
  },

  {
    id: "minimum-window-substring",
    tier: 5,
    title: "Minimum Window Substring",
    blurb: "The shortest stretch of s that holds all of t.",
    fn: "min_window",
    starter: `def min_window(s, t):
    # Return the shortest stretch of s that contains every character of t,
    # or "" if there is none.
    pass
`,
    statement: `Find the shortest unbroken stretch of \`s\` that contains every character of \`t\`, and return that stretch as a string.

- Repeats count. If \`t\` has two \`a\`s, the stretch needs at least two \`a\`s.
- The order of the characters inside the stretch does not matter, and extra characters are fine.
- Uppercase and lowercase are different characters.
- If no stretch of \`s\` contains all of \`t\`, return the empty string \`""\`.

Every test has exactly one shortest stretch, so there is never a tie to break.

The big hidden test has an \`s\` of more than 60,000 characters. Restarting the search from every position is far too slow for it.`,
    examples: [
      { call: `min_window("pinballwizard", "lwz")`, result: `"lwiz"`, why: "It holds an l, a w and a z, and nothing shorter does." },
      { call: `min_window("bookkeeper", "eek")`, result: `"kee"`, why: `t has two e's, so "ke" is not enough.` },
      { call: `min_window("ab", "abc")`, result: `""`, why: "s has no c." },
    ],
    constraints: ["1 <= len(s) <= 100,000", "1 <= len(t) <= 100,000", "s and t contain English letters only."],
    tests: [
      { args: ["pinballwizard", "lwz"], expected: "lwiz", label: "one of each letter needed" },
      { args: ["bookkeeper", "eek"], expected: "kee", label: "t repeats a letter" },
      { args: ["ab", "abc"], expected: "", label: "t is longer than s" },
      { args: ["flipper", "flipper"], expected: "flipper", label: "s equals t", hidden: true },
      { args: ["score", "sox"], expected: "", label: "t needs a character s does not have", hidden: true },
      { args: ["abc", "aa"], expected: "", label: "s has one a but t needs two", hidden: true },
      { args: ["caxxbxxabc", "abc"], expected: "abc", label: "the answer is at the very end of s", hidden: true },
      { args: ["aAbB", "AB"], expected: "AbB", label: "uppercase and lowercase differ", hidden: true },
      {
        // Blocks of "ab" separated by single z's. Covering t takes three z's in a row, so every
        // covering stretch is thousands long, and exactly one pair of neighbouring blocks is shortest.
        argsPy:
          "(''.join('ab' * g + 'z' for g in [2600, 2900, 2450, 2800, 2300, 2050, 2700, 2500, 2950, 2400, 2750, 2650]), 'zabzz')",
        expectedPy: "'z' + 'ab' * 2300 + 'z' + 'ab' * 2050 + 'z'",
        label: "62,000 characters where every covering stretch is thousands long",
        hidden: true,
      },
    ],
    parSeconds: 1500,
    pattern: "window",
    hints: {
      nudge:
        "Once a stretch covers all of t, making it longer never helps. Pull its left edge in instead, and only push the right edge out again when something goes missing.",
      blueprint: [
        "Count how many of each character t needs. Keep a second count of what the current window holds, and a tally of how many different characters have reached their needed count.",
        "Move the right edge across s one character at a time, adding each character to the window's counts. When a character's count reaches exactly what t needs, raise the tally.",
        "Whenever the tally says every needed character is covered, compare the window with the shortest one found so far and remember it if it is shorter.",
        "Then drop the leftmost character and move the left edge in. If that takes a needed character below its count, lower the tally and go back to moving the right edge. Otherwise the window still covers t, so compare and shrink again.",
        "Remember the best start and length, not a copy of the text. Slice s once at the end, or return the empty string if no window ever covered t.",
      ],
    },
    debrief: {
      summary:
        "Both edges only ever move to the right, so each character enters the window once and leaves at most once. The tally of satisfied characters turns the question of whether the window covers t into one comparison, with no recount.",
      time: "O(len(s) + len(t))",
      space: "O(k) for k different characters",
      interviewTip:
        "Say the rhythm out loud: grow the right edge until the window is valid, then shrink the left edge until it is not. The classic bug is raising the tally every time a count is at or above the need. Raise it only at the moment the count reaches the need, or one character gets counted twice.",
    },
    demo: () => {
      const film = new Film();
      const s = "pinballwizard";
      const t = "lwz";
      const sRow = (tones: Record<number, Tone> = {}) => chars(s, { label: "s", index: true, tones });
      const tRow = () => chars(t, { label: "t" });
      let best = "";
      const bestPart = () => text("shortest found", best === "" ? "none yet" : best, best === "" ? undefined : "good");

      film.add(
        "Find the shortest run of characters in s that holds every character of t. Here that means an l, a w and a z, in any order.",
        sRow(),
        tRow(),
        bestPart(),
      );
      const tries: [number, number][] = [
        [4, 9],
        [5, 9],
        [6, 9],
        [7, 9],
      ];
      tries.forEach(([lo, hi], n) => {
        const piece = s.slice(lo, hi + 1);
        const ok = covers(piece, t);
        if (ok) best = piece;
        film.add(
          ok
            ? n === 0
              ? `The stretch "${piece}" has all three, so it counts. It is ${piece.length} long. Can a shorter one do it?`
              : `Trim a letter off the front. "${piece}" still has all three, and it is ${piece.length} long.`
            : `Trim once more and "${piece}" has no l left. It does not count, so ${best.length} is as short as it gets.`,
          sRow(tone(span(lo, hi), ok ? "cool" : "hot")),
          tRow(),
          bestPart(),
        );
      });
      const from = s.indexOf(best);
      film.add(
        `The answer is "${best}". Extra letters inside the stretch, like the i, are fine.`,
        sRow(tone(span(from, from + best.length - 1), "good")),
        tRow(),
        text("answer", best, "good"),
      );
      const s2 = "bookkeeper";
      const t2 = "eek";
      const shortTry = "ke";
      const fullTry = "kee";
      const at2 = s2.indexOf(fullTry);
      film.add(
        `Repeats count. This t has two e's. The stretch "${shortTry}" has only one, so it is not enough.`,
        chars(s2, { label: "s", index: true, tones: tone(span(at2, at2 + shortTry.length - 1), covers(shortTry, t2) ? "good" : "hot") }),
        chars(t2, { label: "t" }),
        text("shortest found", "none yet"),
      );
      film.add(
        `"${fullTry}" has a k and two e's. No shorter stretch covers t, so it is the answer.`,
        chars(s2, { label: "s", index: true, tones: tone(span(at2, at2 + fullTry.length - 1), covers(fullTry, t2) ? "good" : "hot") }),
        chars(t2, { label: "t" }),
        text("answer", fullTry, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const s = "bxacxabc";
      const t = "abc";
      const need: Record<string, number> = {};
      for (const ch of t) need[ch] = (need[ch] ?? 0) + 1;
      const keys = Object.keys(need);
      const have: Record<string, number> = Object.fromEntries(keys.map((ch) => [ch, 0]));
      const lacking = () => keys.filter((ch) => have[ch] < need[ch]);
      let left = 0;
      let best = "";
      let bestStart = 0;
      const sRow = (right: number, extra: Record<number, Tone> = {}) =>
        chars(s, { label: "s", index: true, pointers: { left, right }, tones: { ...tone(span(left, right), "cool"), ...extra } });
      const counts = () =>
        dict(
          keys.map((ch): [string, string] => [ch, `${have[ch]} of ${need[ch]}`]),
          {
            label: "the window has, of what t needs",
            tones: Object.fromEntries(keys.map((ch): [string, Tone] => [ch, have[ch] >= need[ch] ? "good" : "hot"])),
          },
        );
      const bestPart = () => text("shortest so far", best === "" ? "none yet" : best, best === "" ? undefined : "good");
      /** Compare a covering window with the record, and say what happened. */
      const judge = (start: number, piece: string): string => {
        if (best === "") {
          best = piece;
          bestStart = start;
          return `It is ${piece.length} long and the first one found, so remember it.`;
        }
        if (piece.length < best.length) {
          const old = best.length;
          best = piece;
          bestStart = start;
          return `At ${piece.length} long it beats ${old}, so remember it.`;
        }
        return piece.length === best.length
          ? `It is ${piece.length} long, which only ties the record, so the record stands.`
          : `It is ${piece.length} long and the record is ${best.length}, so the record stands.`;
      };

      film.add(
        "t needs one a, one b and one c. Keep a window on s with a left edge and a right edge, and count how many of each needed letter is inside it.",
        chars(s, { label: "s", index: true }),
        counts(),
        bestPart(),
      );
      for (let right = 0; right < s.length; right++) {
        const ch = s[right];
        if (ch in have) have[ch]++;
        const missing = lacking();
        if (missing.length > 0) {
          film.add(
            `Take in "${ch}". ${ch in need ? "" : "t does not need it, but it comes along. "}The window still lacks ${listOf(missing)}, so keep growing to the right.`,
            sRow(right, { [right]: "lit" }),
            counts(),
            bestPart(),
          );
          continue;
        }
        const verdict = judge(left, s.slice(left, right + 1));
        film.add(
          `Take in "${ch}". Every count is met, so "${s.slice(left, right + 1)}" covers t. ${verdict} Now shrink from the left.`,
          sRow(right, { [right]: "lit" }),
          counts(),
          bestPart(),
        );
        while (lacking().length === 0) {
          const gone = s[left];
          if (gone in have) have[gone]--;
          left++;
          if (lacking().length > 0) {
            film.add(
              `Drop "${gone}" from the left. Now the window is short of ${gone}, so shrinking stops. Go back to growing the right edge.`,
              sRow(right),
              counts(),
              bestPart(),
            );
          } else {
            const piece = s.slice(left, right + 1);
            const why = gone in need ? `The window had a spare ${gone}, so` : `t does not need ${gone}, so`;
            film.add(`Drop "${gone}" from the left. ${why} "${piece}" still covers t. ${judge(left, piece)}`, sRow(right), counts(), bestPart());
          }
        }
      }
      film.add(
        `The right edge has reached the end of s. The shortest window that covered t was "${best}". Each edge only ever moved to the right, so the whole search was one pass.`,
        chars(s, { label: "s", index: true, tones: tone(span(bestStart, bestStart + best.length - 1), "good") }),
        counts(),
        text("answer", best, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "word-break",
    tier: 5,
    title: "Word Break",
    blurb: "Can the string be cut into words from the list?",
    fn: "can_segment",
    starter: `def can_segment(s, words):
    # Return True if s can be cut into words from the list with nothing left over.
    pass
`,
    statement: `Return \`True\` if the string \`s\` can be cut into pieces so that every piece is a word from the list \`words\`. Return \`False\` if it cannot.

- The pieces must use up all of \`s\`, in order, with no characters left over and no overlaps.
- A word can be used as many times as you like, and not every word has to be used.
- Matching is exact. No spaces are added, and letter case matters.
- An empty \`s\` needs no pieces at all, so the answer for it is \`True\`.

Taking the longest word that fits first does not always work. Neither does taking the shortest.

Some hidden tests have an enormous number of ways to start cutting and no way to finish. Trying every way one after another will not finish in time.`,
    examples: [
      {
        call: `can_segment("overtime", ["over", "overt", "time"])`,
        result: "True",
        why: `"over" then "time". Starting with "overt" leaves "ime", a dead end.`,
      },
      { call: `can_segment("jackpots", ["jack", "pot", "jackpot", "ts"])`, result: "False", why: "Every way of cutting gets stuck before the end." },
      { call: `can_segment("gogogo", ["go"])`, result: "True", why: "The same word three times." },
    ],
    constraints: ["0 <= len(s) <= 400", "1 <= len(words) <= 20", "Each word has 1 to 20 characters.", "Return a real boolean, True or False."],
    tests: [
      { args: ["overtime", ["over", "overt", "time"]], expected: true, label: "the longest first word leads to a dead end" },
      { args: ["jackpots", ["jack", "pot", "jackpot", "ts"]], expected: false, label: "no cut reaches the end" },
      { args: ["gogogo", ["go"]], expected: true, label: "one word used three times" },
      { args: ["", ["a"]], expected: true, label: "the empty string", hidden: true },
      { args: ["sunsets", ["sun", "sunset", "s"]], expected: true, label: "the shortest first word leads to a dead end", hidden: true },
      { args: ["aaaaa", ["aa", "aaaa"]], expected: false, label: "an odd length from even-length words", hidden: true },
      { args: ["ramp", ["ram", "amp"]], expected: false, label: "two words that would have to overlap", hidden: true },
      {
        argsPy: "('a' * 150 + 'b', ['a' * i for i in range(1, 11)])",
        expected: false,
        label: "150 a's then a b: endless ways to start, none to finish",
        hidden: true,
      },
      {
        // The b sits in the middle and "bb" is a decoy, so peeling words off the back
        // or checking which letters appear in the list does not dodge the trap.
        argsPy: "('a' * 150 + 'b' + 'a' * 150, ['a' * i for i in range(1, 11)] + ['bb'])",
        expected: false,
        label: "a lone b in the middle of 300 a's",
        hidden: true,
      },
    ],
    parSeconds: 1080,
    pattern: "dp",
    hints: {
      nudge:
        "Forget whole cuts for a moment and ask a smaller question about each position: can everything to the left of here be cut cleanly? The answer for one position depends only on answers for earlier positions.",
      blueprint: [
        "Put the words in a set, so that checking whether a piece is a word is instant.",
        "Make a list of True or False marks, one for each cut point from 0 to len(s). A mark means the part of s before that point can be cut into words. Mark point 0 True, because nothing at all needs no words.",
        "Go through the cut points from left to right. For each one, look back at the earlier cut points that are marked True.",
        "If the piece running from one of those marked points up to the current point is a word, mark the current point True and move on to the next.",
        "The answer is the mark at the last cut point, len(s).",
        "To save time, never look back further than the length of the longest word.",
      ],
    },
    debrief: {
      summary:
        "Each cut point is decided once, using only decisions already made. A dead end becomes a single False mark and is never explored again. Plain recursion rediscovers the same dead ends from every route that leads to them, which is what makes it blow up.",
      time: "O(n * L^2) for a string of length n and a longest word of length L",
      space: "O(n) for the marks, plus the set of words",
      interviewTip:
        "Name the input that kills plain recursion: a long run of a's ending in b, with the words a, aa and aaa. Then point out that the recursion only depends on how much of the string is left, so there are just n different questions. That one sentence is the case for dynamic programming.",
    },
    demo: () => {
      const film = new Film();
      const s = "overtime";
      const words = ["over", "overt", "time"];
      const sRow = (tones: Record<number, Tone> = {}) => chars(s, { label: "s", tones });
      const wRow = (lit: string[] = []) => cells(words, { label: "words", tones: tone(lit.map((w) => words.indexOf(w)), "lit") });

      film.add("Can this string be cut into words from the list, using every letter and leaving nothing over?", sRow(), wRow());
      let winner: string[] = [];
      for (const first of ["overt", "over"]) {
        const rest = s.slice(first.length);
        const head = span(0, first.length - 1);
        const tail = span(first.length, s.length - 1);
        film.add(`Try "${first}" as the first piece. It matches the first ${first.length} letters.`, sRow(tone(head, "cool")), wRow([first]));
        if (words.includes(rest)) {
          winner = [first, rest];
          film.add(
            `What is left is "${rest}", and that is a word too. Every letter is used.`,
            sRow({ ...tone(head, "good"), ...tone(tail, "good") }),
            wRow([first, rest]),
          );
        } else {
          film.add(
            `What is left is "${rest}". It is not a word, and no word fits at its start. This cut is stuck.`,
            sRow({ ...tone(head, "dim"), ...tone(tail, "hot") }),
            wRow([first]),
          );
        }
      }
      film.add(
        `One cut that works is enough: "${winner[0]}" then "${winner[1]}". The answer is True.`,
        sRow(tone(span(0, s.length - 1), "good")),
        wRow(winner),
        text("answer", "True", "good"),
      );
      const s2 = "ramp";
      const words2 = ["ram", "amp"];
      film.add(
        `Here "ram" leaves a p and "amp" leaves an r. The two words would have to share the letters in the middle, and pieces cannot overlap. The answer is False.`,
        chars(s2, { label: "s", tones: { ...tone(span(0, 2), "cool"), 3: "hot" } }),
        cells(words2, { label: "words" }),
        text("answer", "False", "hot"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const s = "overtime";
      const words = ["over", "overt", "time"];
      const n = s.length;
      const marks: string[] = Array(n + 1).fill("?");
      const markTones = (extra: Record<number, Tone> = {}) => {
        const out: Record<number, Tone> = {};
        marks.forEach((m, i) => {
          if (m === "yes") out[i] = "good";
          if (m === "no") out[i] = "dim";
        });
        return { ...out, ...extra };
      };
      const sRow = (tones: Record<number, Tone> = {}) => chars(s, { label: "s", tones });
      const markRow = (end: number, extra: Record<number, Tone> = {}) =>
        cells(marks, { label: "cut points: can everything before here be cut into words?", index: true, pointers: { end }, tones: markTones(extra) });
      const wRow = (hit?: string) => cells(words, { label: "words", tones: hit ? { [words.indexOf(hit)]: "lit" } : {} });

      film.add(
        `Number the places where s could be cut: 0 is before the first letter and ${n} is after the last. For each one, ask whether all the letters before it can be cut into words.`,
        sRow(),
        markRow(0),
        wRow(),
      );
      marks[0] = "yes";
      film.add(
        "Cut point 0 has nothing before it, and nothing needs no words. Mark it yes. Every other mark is worked out from earlier marks.",
        sRow(),
        markRow(0, { 0: "lit" }),
        wRow(),
      );
      for (let end = 1; end <= n; end++) {
        const tried: string[] = [];
        let from = -1;
        for (let start = 0; start < end && from < 0; start++) {
          if (marks[start] !== "yes") continue;
          const piece = s.slice(start, end);
          if (words.includes(piece)) from = start;
          else tried.push(`"${piece}"`);
        }
        if (from >= 0) {
          const piece = s.slice(from, end);
          marks[end] = "yes";
          film.add(
            `Cut point ${end}: "${piece}" is a word, and it starts at cut point ${from}, which is marked yes. So the first ${end} letters can be cut. Mark yes.`,
            sRow(tone(span(from, end - 1), "good")),
            markRow(end, { [from]: "cool", [end]: "lit" }),
            wRow(piece),
          );
        } else {
          marks[end] = "no";
          const verdict =
            tried.length === 0
              ? "No earlier point is marked yes."
              : tried.length === 1
                ? `That leaves ${tried[0]}, which is not a word.`
                : `That leaves ${listOf(tried)}, and ${tried.length === 2 ? "neither is" : "none of them is"} a word.`;
          film.add(
            `Cut point ${end}: a word ending here must start at a point marked yes. ${verdict} Mark no.`,
            sRow({ [end - 1]: "lit" }),
            markRow(end, { [end]: "hot" }),
            wRow(),
          );
        }
      }
      const answer = marks[n] === "yes";
      film.add(
        `The last cut point is marked ${marks[n]}, so the answer is ${answer ? "True" : "False"}. The yes at cut point 5 came from "overt" and led nowhere, but that only cost a few quick lookups, not a whole abandoned search.`,
        sRow(answer ? tone(span(0, n - 1), "good") : {}),
        markRow(n, { [n]: answer ? "good" : "hot" }),
        text("answer", answer ? "True" : "False", answer ? "good" : "hot"),
      );
      // How many ways the slow search can cut a run of 40 a's using the words a, aa and aaa.
      const run = 40;
      const ways = [1];
      for (let i = 1; i <= run; i++) ways.push(ways[i - 1] + (ways[i - 2] ?? 0) + (ways[i - 3] ?? 0));
      film.add(
        `Now picture ${run} a's ending in b, with the words a, aa and aaa. Trying every cut means billions of attempts that all die at the b. The marks row needs one decision per cut point.`,
        text("ways to cut the a's", `about ${Math.round(ways[run] / 1e9)} billion`, "hot"),
        text("marks to fill in", run + 2, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "n-queens",
    tier: 5,
    title: "N-Queens",
    blurb: "Count the ways to seat n queens in peace.",
    fn: "count_queens",
    starter: `def count_queens(n):
    # Return how many ways n queens fit on an n by n board with no two attacking each other.
    pass
`,
    statement: `A chess queen attacks along her row, her column and both diagonals, as far as the board goes.

Return how many different ways \`n\` queens can be placed on an \`n\` by \`n\` board so that no queen attacks another. That means no two queens share a row, a column or a diagonal.

- Return the count as an integer, not the boards themselves.
- Two arrangements are different if any square differs. Mirror images and rotations each count separately.
- For some board sizes there is no way at all, and the answer is \`0\`.

Listing every possible arrangement of queens and checking each one is far too slow for the larger boards.`,
    examples: [
      { call: "count_queens(4)", result: "2", why: "The two arrangements are mirror images of each other." },
      { call: "count_queens(1)", result: "1", why: "One queen on the only square." },
      { call: "count_queens(3)", result: "0" },
    ],
    constraints: ["1 <= n <= 9"],
    tests: [
      { args: [1], expected: 1, label: "a single square" },
      { args: [4], expected: 2, label: "the smallest board with real choices" },
      { args: [2], expected: 0, label: "too small: any two queens attack" },
      { args: [3], expected: 0, label: "still no way to fit three", hidden: true },
      { args: [5], expected: 10, label: "a 5 by 5 board", hidden: true },
      { args: [6], expected: 4, label: "a bigger board with fewer ways", hidden: true },
      { args: [7], expected: 40, label: "a 7 by 7 board", hidden: true },
      { args: [8], expected: 92, label: "the classic chessboard", hidden: true },
      { args: [9], expected: 352, label: "too big to try every arrangement", hidden: true },
    ],
    parSeconds: 1380,
    pattern: "backtracking",
    hints: {
      nudge:
        "Every row must hold exactly one queen, so place them one row at a time. The moment a row has no safe square, stop and change an earlier choice instead of filling in the rest of a board that is already broken.",
      blueprint: [
        "Work down the board one row at a time. Each row gets exactly one queen, so the only choice per row is her column.",
        "Keep three sets of what is already taken: columns, falling diagonals and rising diagonals. Row minus column is the same number all along a falling diagonal. Row plus column is the same all along a rising one.",
        "In the current row, try each column in turn. Skip it if the column or either of its diagonals is already in a set.",
        "For a safe square, add its column and both diagonals to the sets, solve the next row, then remove them again so the next column starts clean.",
        "When the row number reaches n, every row holds a queen. Count one arrangement.",
        "Add up the counts from every column tried and return the total for the first row.",
      ],
    },
    debrief: {
      summary:
        "Placing one queen per row and checking each new queen against three sets throws out a bad start at once, along with every full board that would have grown from it. Undoing each choice afterwards lets the same three sets serve the whole search.",
      time: "O(n!) in the worst case, far less in practice because bad starts are cut off early",
      space: "O(n) for the sets and the depth of the recursion",
      interviewTip:
        "State the two diagonal rules before you code: row minus column names a falling diagonal, and row plus column names a rising one. With those, the safety check is three set lookups and no scan of the board. Then describe the rhythm of backtracking in three words: choose, explore, undo.",
    },
    demo: () => {
      const film = new Film();
      const n = 4;
      const labels = span(0, n - 1);
      const squares = labels.flatMap((r) => labels.map((c) => [r, c] as [number, number]));
      const view = (queens: [number, number][], tones: Record<string, Tone> = {}) =>
        grid(boardOf(n, queens), { label: "board", rowLabels: labels, colLabels: labels, tones });
      const mark = (list: [number, number][], t: Tone): Record<string, Tone> => Object.fromEntries(list.map(([r, c]) => [`${r},${c}`, t]));
      const hitBy = (queens: [number, number][]) =>
        squares.filter(([r, c]) => !queens.some(([qr, qc]) => qr === r && qc === c) && queens.some(([qr, qc]) => attacks(qr, qc, r, c)));

      film.add(`The board is ${n} by ${n}. The goal is to place ${n} queens so that no queen can attack another.`, view([]), text("safe arrangements found", 0));
      const lone: [number, number][] = [[0, 1]];
      film.add(
        "A queen attacks along her row, her column and both diagonals. With one queen here, no other queen may stand on any marked square.",
        view(lone, { ...mark(hitBy(lone), "hot"), ...mark(lone, "lit") }),
        text("safe arrangements found", 0),
      );
      const stuck: [number, number][] = [
        [0, 0],
        [1, 2],
        [3, 1],
      ];
      const emptyRow = 2;
      const blocked = hitBy(stuck).filter(([r]) => r === emptyRow);
      film.add(
        `These three queens are safe from each other. But between them they attack ${blocked.length === n ? "every square" : "most squares"} of row ${emptyRow}, so the fourth queen has nowhere to go.`,
        view(stuck, { ...mark(blocked, "hot"), ...mark(stuck, "cool") }),
        text("safe arrangements found", 0),
      );
      // Every way to put one queen in each row, kept only if no two queens attack.
      const safeBoards: [number, number][][] = [];
      for (let code = 0; code < n ** n; code++) {
        const board = labels.map((r) => [r, Math.floor(code / n ** r) % n] as [number, number]);
        const clash = board.some(([r1, c1], i) => board.some(([r2, c2], j) => i < j && attacks(r1, c1, r2, c2)));
        if (!clash) safeBoards.push(board);
      }
      safeBoards.forEach((board, i) => {
        film.add(
          i === 0
            ? "This arrangement works. Take any two queens: different rows, different columns, and never on the same diagonal."
            : "So does this one. It is the mirror image of the last.",
          view(board, mark(board, "good")),
          text("safe arrangements found", i + 1, "good"),
        );
      });
      film.add(
        `Every other way of placing ${n} queens has a clash somewhere. There are exactly ${safeBoards.length} safe arrangements, so the answer for n = ${n} is ${safeBoards.length}.`,
        view(safeBoards[safeBoards.length - 1] ?? [], mark(safeBoards[safeBoards.length - 1] ?? [], "good")),
        text("answer", safeBoards.length, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const n = 4;
      const labels = span(0, n - 1);
      const queens: number[] = []; // queens[row] = the column of the queen in that row
      let found = 0;
      let givenUp: number[] = []; // rows that ran out of columns since the last frame
      const pairs = (): [number, number][] => queens.map((c, r) => [r, c]);
      const view = (tones: Record<string, Tone> = {}) => grid(boardOf(n, pairs()), { label: "board", rowLabels: labels, colLabels: labels, tones });
      const placed = (t: Tone): Record<string, Tone> => Object.fromEntries(pairs().map(([r, c]) => [`${r},${c}`, t]));
      const safe = (row: number, col: number) => queens.every((c, r) => !attacks(r, c, row, col));
      const tally = (t?: Tone) => text("arrangements found", found, t);

      film.add(
        "Fill the board one row at a time, top to bottom. Each row gets one queen, so the only choice is her column. Try the columns from left to right.",
        view(),
        tally(),
      );
      const place = (row: number) => {
        if (row === n) {
          found++;
          film.add(
            `All ${n} rows hold a queen and none is attacked. That is arrangement ${found}. Count it, then lift the last queen and keep looking.`,
            view(placed("good")),
            tally("good"),
          );
          return;
        }
        let tried = 0;
        let blocked: number[] = [];
        for (let col = 0; col < n; col++) {
          if (!safe(row, col)) {
            blocked.push(col);
            continue;
          }
          const skipped = blocked.length === 0 ? "" : `Column${blocked.length === 1 ? "" : "s"} ${listOf(blocked)} ${blocked.length === 1 ? "is" : "are"} attacked. `;
          let note: string;
          if (givenUp.length > 0) {
            const rows = [...givenUp].sort((x, y) => x - y);
            note = `Nothing else works in row${rows.length === 1 ? "" : "s"} ${listOf(rows)}, so back up to row ${row}. ${skipped}Move that queen along to column ${col}.`;
          } else if (tried > 0) {
            note = `Back in row ${row}. ${skipped}Move the queen along to column ${col}.`;
          } else {
            note = `Row ${row}. ${skipped}Column ${col} is safe, so place ${row === n - 1 ? "the last queen there" : "a queen there and go on to the next row"}.`;
          }
          givenUp = [];
          const marks: Record<string, Tone> = { ...placed("cool"), ...Object.fromEntries(blocked.map((c) => [`${row},${c}`, "hot" as Tone])), [`${row},${col}`]: "lit" };
          queens.push(col);
          film.add(note, view(marks), tally());
          place(row + 1);
          queens.pop();
          tried++;
          blocked = [];
        }
        if (tried === 0) {
          film.add(
            `Row ${row}. Every square is attacked by a queen above. Dead end. Go back up and move the queen in row ${row - 1}.`,
            view({ ...placed("cool"), ...Object.fromEntries(labels.map((c) => [`${row},${c}`, "hot" as Tone])) }),
            tally(),
          );
        } else {
          givenUp.push(row);
        }
      };
      place(0);
      const spent = givenUp.filter((r) => r > 0).sort((x, y) => x - y);
      film.add(
        `${spent.length > 0 ? `Nothing else works in row${spent.length === 1 ? "" : "s"} ${listOf(spent)}, and row 0` : "Row 0"} has run out of columns, so the search is over with ${found} arrangements. Each dead end was dropped after two or three queens, long before a full board was built.`,
        view(),
        text("answer", found, "good"),
      );
      return film.frames;
    },
  },
];
