import type { Level } from "../types";
import { Film, bars, cells, grid, text, tone, span, type Tone } from "@/lib/viz";

/** A negative number in brackets, so a sum reads cleanly: 3 + (-1). */
const signed = (v: number) => (v < 0 ? `(${v})` : String(v));

/** "3", "3 and 4", "3, 4 and 5". */
const listOf = (items: (string | number)[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/** "1 day", "3 days". */
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

type Cell = [number, number];
/** Up, down, left, right. Never diagonal. */
const STEPS: Cell[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];
const at = (r: number, c: number) => `${r},${c}`;
const isLand = (g: number[][], r: number, c: number) => r >= 0 && r < g.length && c >= 0 && c < g[0].length && g[r][c] === 1;

/** Fewest coins for every amount from 0 to `amount`. null means it cannot be made. */
function fewestCoins(coins: number[], amount: number): (number | null)[] {
  const table: (number | null)[] = [0];
  for (let a = 1; a <= amount; a++) {
    let best: number | null = null;
    for (const coin of coins) {
      const before = coin <= a ? table[a - coin] : null;
      if (before !== null && (best === null || before + 1 < best)) best = before + 1;
    }
    table.push(best);
  }
  return table;
}

/**
 * Tier 4: Multiball. Hard.
 * Several moving parts at once: two pointers that have to agree, a flood that
 * must not loop, a table that builds on itself, a stack of unfinished business.
 */
export const tier4: Level[] = [
  {
    id: "three-sum",
    tier: 4,
    title: "Three Sum",
    blurb: "Find every trio of numbers that adds up to zero.",
    fn: "three_sum",
    starter: `def three_sum(nums):
    # Return a list of every unique triplet of values that adds up to zero.
    pass
`,
    statement: `Return every unique triplet of values from \`nums\` that adds up to zero.

A triplet uses three **different positions** in the list. A value can appear twice in one triplet only if it appears at least twice in \`nums\`.

- Return a list of triplets. Each triplet is a list of three numbers.
- No duplicate triplets. Two triplets with the same three values are the same triplet, whatever order they are written in. So \`[-1, 0, 1]\` and \`[1, -1, 0]\` are one answer, not two.
- The triplets can come in any order, and the three numbers inside a triplet can be in any order.
- If no triplet works, or there are fewer than three numbers, return an empty list.

Watch the clock on the big inputs. Checking every possible trio is far too slow once there are a couple of thousand numbers.`,
    examples: [
      {
        call: "three_sum([-1, 0, 1, 2, -1, -4])",
        result: "[[-1, -1, 2], [-1, 0, 1]]",
        why: "-1 is in the list twice, so one triplet can use it twice.",
      },
      { call: "three_sum([0, 0, 0, 0])", result: "[[0, 0, 0]]", why: "Four zeros still make only one unique triplet." },
      { call: "three_sum([1, 2, 3, 4])", result: "[]" },
    ],
    constraints: ["0 <= len(nums) <= 3,000", "-100,000 <= nums[i] <= 100,000", "nums is not sorted and can contain repeats."],
    tests: [
      {
        args: [[-1, 0, 1, 2, -1, -4]],
        expected: [
          [-1, -1, 2],
          [-1, 0, 1],
        ],
        label: "two triplets, one using a repeated value",
      },
      { args: [[0, 0, 0, 0]], expected: [[0, 0, 0]], label: "all zeros give exactly one triplet" },
      { args: [[1, 2, 3, 4]], expected: [], label: "no triplet adds to zero" },
      { args: [[5, -5]], expected: [], label: "fewer than three numbers", hidden: true },
      { args: [[]], expected: [], label: "an empty list", hidden: true },
      {
        args: [[-2, 0, 0, 2, 2, -2, 0, 2]],
        expected: [
          [-2, 0, 2],
          [0, 0, 0],
        ],
        label: "many repeats, still only two triplets",
        hidden: true,
      },
      {
        args: [[6, -2, 1, -4, 3, -2, 1, 6]],
        expected: [
          [-4, -2, 6],
          [-4, 1, 3],
          [-2, 1, 1],
        ],
        label: "unsorted input with repeated pairs",
        hidden: true,
      },
      { args: [[3, 1, 4, 1, 5, 9]], expected: [], label: "all positive, so nothing can cancel", hidden: true },
      {
        // 2,400 numbers that all leave remainder 1 when divided by 4, so no three of them can
        // sum to zero. The handful of extras at the end create exactly five triplets.
        argsPy: "([4 * k + 1 for k in range(1199, -1201, -1)] + [0, 0, 0, -5, -5, -401, 2003, 2003, -4797],)",
        expected: [
          [0, 0, 0],
          [-5, 0, 5],
          [-401, 0, 401],
          [-2003, 0, 2003],
          [-4797, 0, 4797],
        ],
        label: "2,400 numbers, too many to check every trio",
        hidden: true,
      },
    ],
    comparator: "unordered_nested",
    parSeconds: 960,
    pattern: "twopointers",
    hints: {
      nudge:
        "Sort the numbers first. Once one number is fixed, finding two others with a known total in a sorted list does not need a nested loop. Sorting also puts equal values side by side.",
      blueprint: [
        "Sort the list. Small numbers are now on the left, big ones on the right, and equal values are neighbours.",
        "Walk an index i across the list. nums[i] is the first number of the triplet. If it equals the value just before it, skip it, because that first number has already been handled.",
        "For each i, put a pointer lo just after i and a pointer hi on the last number. Add the three numbers.",
        "If the total is below zero, move lo right to get a bigger number. If it is above zero, move hi left to get a smaller one.",
        "If the total is zero, record the triplet. Then move both pointers inward, and keep moving each one while it sits on the same value it just used.",
        "Stop the inner search when lo meets hi. You can stop everything once nums[i] is above zero, since three positive numbers cannot cancel out.",
      ],
    },
    debrief: {
      summary:
        "Sorting turns the hunt for the second and third numbers into a walk from both ends. A total that is too small can only be fixed by a bigger low number, and one that is too big only by a smaller high number, so every step safely rules out one candidate. Sorting also lines up equal values, so skipping a neighbour that matches is all it takes to avoid duplicate triplets.",
      time: "O(n^2)",
      space: "O(n) for the sorted copy, not counting the answer",
      interviewTip:
        "Say where duplicates come from before you code: a repeated first number, and repeated values under the two pointers. Interviewers watch for those skip steps. Collecting sorted tuples in a set also works, but call it the fallback.",
    },
    demo: () => {
      const film = new Film();
      const nums = [-1, 0, 1, 2, -1, -4];
      const found: string[] = [];
      const foundText = () => (found.length ? found.join("  ") : "none yet");
      film.add(
        "Pick any three numbers from three different positions. The question is which picks add up to exactly zero.",
        cells(nums, { label: "nums", index: true }),
        text("triplets found", foundText()),
      );
      let shownMiss = false;
      for (let i = 0; i < nums.length; i++) {
        for (let j = i + 1; j < nums.length; j++) {
          for (let k = j + 1; k < nums.length; k++) {
            const sum = nums[i] + nums[j] + nums[k];
            const sumText = `${nums[i]} + ${signed(nums[j])} + ${signed(nums[k])} = ${sum}`;
            const where = `Positions ${i}, ${j} and ${k}: ${sumText}.`;
            if (sum !== 0) {
              // One example of a miss is enough. Showing all of them would be the whole brute force.
              if (shownMiss) continue;
              shownMiss = true;
              film.add(
                `${where} Not zero, so this pick does not count.`,
                cells(nums, { label: "nums", index: true, tones: tone([i, j, k], "hot") }),
                text("triplets found", foundText()),
                text("sum of this pick", sum, "hot"),
              );
              continue;
            }
            const key = `[${[nums[i], nums[j], nums[k]].sort((a, b) => a - b).join(", ")}]`;
            const repeat = found.includes(key);
            if (!repeat) found.push(key);
            film.add(
              repeat
                ? `${where} Zero again, but these are the same three values as a triplet already found. It is listed only once.`
                : `${where} Zero, so this triplet goes in the answer.`,
              cells(nums, { label: "nums", index: true, tones: tone([i, j, k], repeat ? "cool" : "good") }),
              text("triplets found", foundText(), repeat ? undefined : "good"),
              text("sum of this pick", sum, repeat ? "cool" : "good"),
            );
          }
        }
      }
      film.add(
        `Every other pick misses zero. The answer is the ${found.length} unique triplets, in any order.`,
        cells(nums, { label: "nums", index: true }),
        text("triplets found", foundText(), "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const raw = [-1, 0, 1, 2, -1, -4];
      const nums = [...raw].sort((a, b) => a - b);
      const n = nums.length;
      const found: string[] = [];
      const foundText = () => (found.length ? found.join("  ") : "none yet");
      const done: number[] = [];
      film.add("The numbers arrive in no useful order. Hunting for trios in this means trying everything.", cells(raw, { label: "nums" }), text("triplets found", foundText()));
      film.add(
        "So sort them first. Small numbers are now on the left, big ones on the right, and equal values sit side by side.",
        cells(nums, { label: "sorted nums" }),
        text("triplets found", foundText()),
      );
      for (let i = 0; i < n - 2; i++) {
        if (nums[i] > 0) {
          film.add(
            "The first number is now above zero. Everything to its right is at least as big, and three positive numbers cannot cancel out. The search is over.",
            cells(nums, { label: "sorted nums", pointers: { i }, tones: { ...tone(done, "dim"), [i]: "hot" } }),
            text("triplets found", foundText()),
          );
          break;
        }
        if (i > 0 && nums[i] === nums[i - 1]) {
          film.add(
            `The next first number is another ${nums[i]}. Every triplet that starts with ${nums[i]} has already been found, so skip it.`,
            cells(nums, { label: "sorted nums", pointers: { i }, tones: { ...tone(done, "dim"), [i]: "hot" } }),
            text("triplets found", foundText()),
          );
          done.push(i);
          continue;
        }
        let lo = i + 1;
        let hi = n - 1;
        film.add(
          `Fix ${nums[i]} as the first number. Put lo just after it and hi on the last number. The other two numbers will come from the stretch those pointers cover.`,
          cells(nums, { label: "sorted nums", pointers: { i, lo, hi }, tones: { ...tone(done, "dim"), [i]: "cool" } }),
          text("triplets found", foundText()),
        );
        const foundBefore = found.length;
        let lows = 0;
        let highs = 0;
        while (lo < hi) {
          const total = nums[i] + nums[lo] + nums[hi];
          const sumText = `${nums[i]} + ${signed(nums[lo])} + ${signed(nums[hi])} = ${total}`;
          const pointers = { i, lo, hi };
          if (total === 0) {
            found.push(`[${nums[i]}, ${nums[lo]}, ${nums[hi]}]`);
            film.add(
              `${sumText}. A triplet. Record it, then move both pointers inward, past any repeats of the two values just used.`,
              cells(nums, { label: "sorted nums", pointers, tones: { ...tone(done, "dim"), [i]: "good", [lo]: "good", [hi]: "good" } }),
              text("triplets found", foundText(), "good"),
              text("total", total, "good"),
            );
            lo++;
            hi--;
            while (lo < hi && nums[lo] === nums[lo - 1]) lo++;
            while (lo < hi && nums[hi] === nums[hi + 1]) hi--;
            continue;
          }
          const again = total < 0 ? lows++ > 0 : highs++ > 0;
          film.add(
            total < 0
              ? again
                ? `${sumText}. Still too small, so lo steps right again.`
                : `${sumText}. Too small. Only a bigger low number can raise the total, so lo steps right.`
              : again
                ? `${sumText}. Still too big, so hi steps left again.`
                : `${sumText}. Too big. Only a smaller high number can lower the total, so hi steps left.`,
            cells(nums, { label: "sorted nums", pointers, tones: { ...tone(done, "dim"), [i]: "cool", [lo]: "lit", [hi]: "lit" } }),
            text("triplets found", foundText()),
            text("total", total, "hot"),
          );
          if (total < 0) lo++;
          else hi--;
        }
        const got = found.length - foundBefore;
        film.add(
          got === 0
            ? `lo and hi have met, so every pair that could go with ${nums[i]} has been ruled out. No triplet starts with ${nums[i]}.`
            : `lo and hi have met. Every triplet that starts with ${nums[i]} is recorded: ${got} of them.`,
          cells(nums, { label: "sorted nums", pointers: { i }, tones: { ...tone(done, "dim"), [i]: got === 0 ? "dim" : "good" } }),
          text("triplets found", foundText()),
        );
        done.push(i);
      }
      film.add(
        "Every first number has had its turn. The recorded triplets are the answer, and skipping repeats kept duplicates out without any clean-up.",
        cells(nums, { label: "sorted nums", tones: tone(done, "dim") }),
        text("triplets found", foundText(), "good"),
      );
      return film.frames;
    },
  },

  {
    id: "container-with-most-water",
    tier: 4,
    title: "Most Water",
    blurb: "Pick the two walls that hold the most water.",
    fn: "max_water",
    starter: `def max_water(heights):
    # Return the most water any two of the walls can hold between them.
    pass
`,
    statement: `A row of thin vertical walls stands on flat ground. Wall \`i\` stands at position \`i\` and is \`heights[i]\` tall.

Pick any two walls. Together with the ground they make a tank. Water fills the tank up to the top of the **shorter** wall and no higher, so the tank holds:

- the distance between the two walls (the difference of their positions)
- times the height of the shorter wall.

Walls standing between your two do not get in the way. Ignore them.

Return the most water any pair of walls can hold, as a whole number.

Watch the clock on the big inputs. Trying every pair of walls is far too slow for tens of thousands of walls.`,
    examples: [
      {
        call: "max_water([3, 9, 4, 2, 8, 5])",
        result: "24",
        why: "Walls 1 and 4 are 3 apart and the shorter one is 8 tall. 3 * 8 = 24.",
      },
      {
        call: "max_water([4, 1, 9, 9, 1, 4])",
        result: "20",
        why: "The two 9s are only 1 apart and hold 9. The two 4s are 5 apart and hold 20.",
      },
      { call: "max_water([5, 3])", result: "3" },
    ],
    constraints: ["2 <= len(heights) <= 100,000", "0 <= heights[i] <= 100,000", "The answer is 0 when no pair can hold any water."],
    tests: [
      { args: [[3, 9, 4, 2, 8, 5]], expected: 24, label: "a mixed row of walls" },
      { args: [[5, 3]], expected: 3, label: "only two walls" },
      { args: [[4, 1, 9, 9, 1, 4]], expected: 20, label: "the two tallest walls are not the best pair" },
      { args: [[6, 6, 6, 6]], expected: 18, label: "equal heights, so the widest pair wins", hidden: true },
      { args: [[0, 7]], expected: 0, label: "a wall of height zero holds nothing", hidden: true },
      { args: [[1, 2, 3, 4, 5, 6]], expected: 9, label: "steadily rising walls", hidden: true },
      { args: [[2, 100, 100, 2, 1]], expected: 100, label: "a tall close pair beats a wide low pair", hidden: true },
      {
        argsPy: "([(i * 7919) % 10007 + 1 for i in range(50000)],)",
        expected: 495818760,
        label: "50,000 walls, too many to try every pair",
        hidden: true,
      },
    ],
    parSeconds: 780,
    pattern: "twopointers",
    hints: {
      nudge:
        "Start with the widest tank there is: the first wall and the last wall. Every other pair is narrower, so the only way to beat it is a higher water level. Which of the two walls is holding the level down?",
      blueprint: [
        "Put one pointer on the first wall and one on the last. Keep a best-so-far that starts at 0.",
        "Work out the water for the current pair: the distance between the pointers times the shorter of the two walls. Update the best if this is bigger.",
        "Move the pointer that sits on the shorter wall one step inward. If the walls are equal, move either one.",
        "Why the shorter one: it sets the water level. Every other partner for it is closer, so the tank would be narrower with a level that is no higher. That wall has already had its best tank.",
        "Repeat until the two pointers meet, then return the best.",
      ],
    },
    debrief: {
      summary:
        "The shorter wall of the current pair caps the water level, and its current partner is the farthest one still in play. So no other tank using that wall can beat the one just measured, and it is safe to drop it for good. Each step drops one wall, so a single pass covers every pair that could matter.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "The code is about six lines, so the interviewer is grading the argument. Say out loud why the shorter wall can be dropped: any other tank it joins is narrower and no deeper. If you cannot explain that, the solution looks memorised.",
    },
    demo: () => {
      const film = new Film();
      const h = [2, 7, 9, 9, 6, 1];
      const n = h.length;
      const holds = (i: number, j: number) => (j - i) * Math.min(h[i], h[j]);
      // The true best pair, found by trying them all, and the two tallest walls for comparison.
      let best: Cell = [0, 1];
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (holds(i, j) > holds(best[0], best[1])) best = [i, j];
        }
      }
      const byHeight = span(0, n - 1).sort((a, b) => h[b] - h[a] || a - b);
      const tallest: Cell = [Math.min(byHeight[0], byHeight[1]), Math.max(byHeight[0], byHeight[1])];
      const widest: Cell = [0, n - 1];
      film.add(
        "Each bar is a wall. Its place in the row is its position, and its height is the number. Any two walls make a tank.",
        bars(h, { label: "heights" }),
      );
      const show = (note: string, [i, j]: Cell, isBest = false) =>
        film.add(
          note,
          bars(h, { label: "heights", tones: tone([i, j], isBest ? "good" : "lit") }),
          text("distance apart", j - i),
          text("shorter wall", Math.min(h[i], h[j])),
          text("water held", holds(i, j), isBest ? "good" : undefined),
        );
      const sums = ([i, j]: Cell) => `${j - i} times ${Math.min(h[i], h[j])} is ${holds(i, j)}`;
      show(
        `Take the two end walls. They are ${n - 1} apart, but the water stops at the top of the shorter one, which is only ${Math.min(h[0], h[n - 1])} tall. ${sums(widest)}.`,
        widest,
      );
      show(
        `Now the two tallest walls, ${tallest[0]} and ${tallest[1]}. The water can rise to ${Math.min(h[tallest[0]], h[tallest[1]])}, but the walls are only ${tallest[1] - tallest[0]} apart. ${sums(tallest)}.`,
        tallest,
      );
      show(
        `Walls ${best[0]} and ${best[1]} strike a balance: ${best[1] - best[0]} apart, with the shorter one ${Math.min(h[best[0]], h[best[1]])} tall. ${sums(best)}, and no pair here holds more.`,
        best,
        true,
      );
      film.add(
        `So the answer is ${holds(best[0], best[1])}. The widest pair lost and the tallest pair lost. What counts is the distance times the shorter height.`,
        bars(h, { label: "heights", tones: tone(best, "good") }),
        text("answer", holds(best[0], best[1]), "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const h = [2, 7, 9, 9, 6, 1];
      let left = 0;
      let right = h.length - 1;
      let best = 0;
      const dropped: number[] = [];
      let explained = false;
      film.add(
        "Start with the widest tank there is: one pointer on the first wall and one on the last. Every other pair is narrower than this one.",
        bars(h, { label: "heights", pointers: { left, right } }),
        text("best so far", best),
      );
      while (left < right) {
        const width = right - left;
        const level = Math.min(h[left], h[right]);
        const holds = width * level;
        const isBest = holds > best;
        if (isBest) best = holds;
        film.add(
          `Walls ${left} and ${right} are ${width} apart and the shorter one is ${level} tall. ${width} times ${level} is ${holds}. ${isBest ? "That is a new best." : `The best stays ${best}.`}`,
          bars(h, { label: "heights", pointers: { left, right }, tones: { ...tone(dropped, "dim"), [left]: "lit", [right]: "lit" } }),
          text("best so far", best, isBest ? "good" : "cool"),
          text("this tank", holds, isBest ? "good" : undefined),
        );
        const moveLeft = h[left] < h[right];
        const short = moveLeft ? left : right;
        const tall = moveLeft ? right : left;
        const side = moveLeft ? "left" : "right";
        const dropNote =
          h[left] === h[right]
            ? `Both walls are ${level} tall, so neither can do better with a closer partner. Either can go. Drop wall ${short} and move ${side} inward.`
            : explained
              ? `Wall ${short} is the shorter one this time. It has just had its widest possible tank, so drop it and move ${side} inward.`
              : `Wall ${short} is the shorter one, so it sets the water level. Any other partner for it would be closer and could not hold more. Drop wall ${short} and move ${side} inward.`;
        explained = true;
        film.add(
          dropNote,
          bars(h, { label: "heights", pointers: { left, right }, tones: { ...tone(dropped, "dim"), [short]: "hot", [tall]: "cool" } }),
          text("best so far", best, "cool"),
          text("this tank", holds),
        );
        dropped.push(short);
        if (moveLeft) left++;
        else right--;
      }
      film.add(
        `The pointers have met, so no pairs are left. Each wall was dropped only after its best possible tank had been measured. The answer is ${best}.`,
        bars(h, { label: "heights", pointers: { left, right }, tones: tone(dropped, "dim") }),
        text("best so far", best, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "number-of-islands",
    tier: 4,
    title: "Count the Islands",
    blurb: "How many separate pieces of land are on the map?",
    fn: "count_islands",
    starter: `def count_islands(grid):
    # Return how many separate islands of 1s the grid contains.
    pass
`,
    statement: `\`grid\` is a map, given as a list of rows. Every cell is the integer \`1\` for land or \`0\` for water.

Two land cells belong to the same island when you can walk from one to the other stepping only **up, down, left or right** across land. Cells that touch only at a corner are **not** connected.

Return how many islands the map has, as a whole number.

- Everything outside the map counts as water.
- A map with no land has 0 islands. An empty map, \`[]\`, also has 0.
- You are allowed to change \`grid\` while you work.`,
    examples: [
      {
        call: "count_islands([[1, 1, 0], [0, 1, 0], [0, 0, 1]])",
        result: "2",
        why: "Three joined cells at the top, and one cell in the corner that touches them only diagonally.",
      },
      { call: "count_islands([[1, 0], [0, 1]])", result: "2", why: "Diagonal neighbours do not connect." },
      { call: "count_islands([[0, 0], [0, 0]])", result: "0" },
    ],
    constraints: [
      "0 <= number of rows <= 200",
      "Every row has the same length, from 1 to 200.",
      "Every cell is the integer 0 or 1, not a string.",
      "A single island can wind through more than a thousand cells.",
    ],
    tests: [
      {
        args: [
          [
            [1, 1, 0, 0, 0],
            [1, 0, 0, 1, 1],
            [0, 0, 0, 1, 0],
            [0, 1, 0, 0, 0],
          ],
        ],
        expected: 3,
        label: "a small map with three islands",
      },
      {
        args: [
          [
            [1, 0],
            [0, 1],
          ],
        ],
        expected: 2,
        label: "diagonal neighbours stay separate",
      },
      {
        args: [
          [
            [0, 0, 0],
            [0, 0, 0],
          ],
        ],
        expected: 0,
        label: "all water",
      },
      { args: [[]], expected: 0, label: "an empty map", hidden: true },
      {
        args: [
          [
            [1, 1, 1],
            [1, 1, 1],
          ],
        ],
        expected: 1,
        label: "all land is one island",
        hidden: true,
      },
      { args: [[[1, 0, 1, 1, 0, 1]]], expected: 3, label: "a single row", hidden: true },
      { args: [[[1], [1], [0], [1]]], expected: 2, label: "a single column", hidden: true },
      {
        args: [
          [
            [1, 0, 1],
            [1, 0, 1],
            [1, 1, 1],
          ],
        ],
        expected: 1,
        label: "a U shape whose two arms join at the bottom",
        hidden: true,
      },
      {
        // Columns 0-39: one snake, 1,230 cells long, that runs along every even row and turns
        // at alternate ends. Column 40: water. Columns 41-59: 570 single cells in a checkerboard,
        // each touching the others only at corners. 1 + 19 * 30 = 571.
        argsPy:
          "([[(1 if (r % 2 == 0 or c == (39 if r % 4 == 1 else 0)) else 0) if c < 40 else (1 if c > 40 and (r + c) % 2 == 0 else 0) for c in range(60)] for r in range(60)],)",
        expectedPy: "1 + 19 * 30",
        label: "a 60 by 60 map with one long winding island",
        hidden: true,
      },
    ],
    parSeconds: 840,
    pattern: "graph",
    hints: {
      nudge:
        "The first time you step on an island, you need a way to mark every cell of it so you never count it again. After that, the answer is just how many times you had to start marking.",
      blueprint: [
        "Keep a count of islands, and a way to remember which land cells you have visited: a set, a second grid, or overwriting visited land with 0.",
        "Scan every cell, row by row. Skip water, and skip land you have already visited.",
        "When you reach unvisited land you have found a new island. Add 1 to the count.",
        "Then visit the whole island. Put that cell on a stack. While the stack is not empty, take a cell off and push each up, down, left or right neighbour that is inside the map, is land and is unvisited. Mark a cell as visited when you push it.",
        "Use a stack or a queue for this, not a function that calls itself. A long winding island can be over a thousand cells deep, and Python stops a function that has called itself about 1,000 levels deep.",
        "When the scan reaches the end, return the count.",
      ],
    },
    debrief: {
      summary:
        "Each flood starts from one unvisited land cell and marks everything it can reach, so one flood is exactly one island. Because a cell is marked the moment it goes on the stack, no cell is handled twice, and the whole map is covered in a single pass.",
      time: "O(rows * cols)",
      space: "O(rows * cols)",
      interviewTip:
        "Name the search you are using. The recursive flood is the shortest to write, but say its risk out loud: Python's recursion limit on one big island. Then offer the stack or queue version. Also ask whether you may modify the grid, because that removes the need for a visited set.",
    },
    demo: () => {
      const film = new Film();
      const g = [
        [1, 1, 0, 0, 1, 1],
        [1, 0, 0, 0, 0, 1],
        [0, 0, 1, 0, 0, 0],
        [0, 1, 0, 0, 1, 0],
      ];
      // Work out which cells belong together, so each island can be lit as a whole.
      const seen = new Set<string>();
      const islands: Cell[][] = [];
      const water: Record<string, Tone> = {};
      g.forEach((row, r) =>
        row.forEach((v, c) => {
          if (v === 0) water[at(r, c)] = "dim";
          if (v !== 1 || seen.has(at(r, c))) return;
          const island: Cell[] = [];
          const todo: Cell[] = [[r, c]];
          seen.add(at(r, c));
          while (todo.length) {
            const [cr, cc] = todo.pop()!;
            island.push([cr, cc]);
            for (const [dr, dc] of STEPS) {
              if (isLand(g, cr + dr, cc + dc) && !seen.has(at(cr + dr, cc + dc))) {
                seen.add(at(cr + dr, cc + dc));
                todo.push([cr + dr, cc + dc]);
              }
            }
          }
          islands.push(island);
        }),
      );
      film.add("This is a map seen from above. Every 1 is land and every 0 is water.", grid(g, { label: "grid", tones: water }), text("islands", 0));
      const counted: Record<string, Tone> = {};
      let cornerShown = false;
      islands.forEach((island, k) => {
        const [r, c] = island[0];
        const tally = `The count is ${k === 0 ? "" : "now "}${k + 1}.`;
        const corner = [
          [-1, -1],
          [-1, 1],
          [1, -1],
          [1, 1],
        ].some(([dr, dc]) => isLand(g, r + dr, c + dc));
        const note =
          island.length > 1
            ? `These ${island.length} land cells touch side to side, so they are one island. ${tally}`
            : !corner
              ? `This cell has water on all four sides and no land at its corners. It is an island on its own. ${tally}`
              : cornerShown
                ? `The cell at the other end of that corner is in the same position: no land beside it, above it or below it. Another island. ${tally}`
                : `This cell touches other land only at a corner. Corners do not join land, so it is an island on its own. ${tally}`;
        if (island.length === 1 && corner) cornerShown = true;
        const now: Record<string, Tone> = {};
        island.forEach(([ir, ic]) => (now[at(ir, ic)] = "lit"));
        film.add(note, grid(g, { label: "grid", tones: { ...water, ...counted, ...now } }), text("islands", k + 1));
        island.forEach(([ir, ic]) => (counted[at(ir, ic)] = "good"));
      });
      film.add(
        `Every piece of land now belongs to a counted island. The answer is ${islands.length}.`,
        grid(g, { label: "grid", tones: { ...water, ...counted } }),
        text("islands", islands.length, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const g = [
        [1, 1, 0, 0, 1],
        [1, 0, 0, 1, 1],
        [0, 0, 1, 0, 0],
        [1, 0, 0, 0, 0],
      ];
      const rows = g.length;
      const cols = g[0].length;
      const seen = new Set<string>();
      const tones: Record<string, Tone> = {};
      let count = 0;
      let quietPops = 0;
      const picture = (stack: Cell[], done = false) => [
        grid(g, { label: "grid", tones: { ...tones }, rowLabels: span(0, rows - 1), colLabels: span(0, cols - 1) }),
        cells(
          stack.map(([r, c]) => at(r, c)),
          { label: "stack: cells still to visit, written row,column" },
        ),
        text("islands", count, done ? "good" : undefined),
      ];
      film.add(
        "Scan the map row by row, looking for land that has not been visited. Keep a count of islands and a stack, which is a to-do list of cells.",
        ...picture([]),
      );
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (g[r][c] !== 1 || seen.has(at(r, c))) continue;
          count++;
          seen.add(at(r, c));
          tones[at(r, c)] = "cool";
          const stack: Cell[] = [[r, c]];
          film.add(
            `The scan reaches row ${r}, column ${c}: land that has not been visited. That is a new island, number ${count}. Mark it and put it on the stack.`,
            ...picture(stack),
          );
          while (stack.length) {
            const [cr, cc] = stack.pop()!;
            tones[at(cr, cc)] = "lit";
            const added: string[] = [];
            for (const [dr, dc] of STEPS) {
              const nr = cr + dr;
              const nc = cc + dc;
              if (isLand(g, nr, nc) && !seen.has(at(nr, nc))) {
                seen.add(at(nr, nc));
                tones[at(nr, nc)] = "cool";
                stack.push([nr, nc]);
                added.push(at(nr, nc));
              }
            }
            film.add(
              added.length
                ? `Take cell ${at(cr, cc)} off the stack. Look up, down, left and right. There is unvisited land at ${listOf(added)}. Mark ${added.length === 1 ? "it" : "them"} now and push ${added.length === 1 ? "it" : "them"} on.`
                : quietPops++ === 0
                  ? `Take cell ${at(cr, cc)} off the stack. Up, down, left and right are all water, the edge of the map, or land already marked. Nothing is added.`
                  : `Take cell ${at(cr, cc)} off the stack. There is no unvisited land next to it, so nothing is added.`,
              ...picture(stack),
            );
            tones[at(cr, cc)] = "good";
          }
          film.add(
            count === 1
              ? "The stack is empty, so every cell of island 1 has been visited and marked. The scan carries on from where it found the island."
              : `The stack is empty again. Island ${count} is fully marked, and the scan moves on.`,
            ...picture(stack),
          );
        }
      }
      film.add(
        `The scan has passed the last cell. Each island was counted once, at the moment its first cell was found. The answer is ${count}.`,
        ...picture([], true),
      );
      return film.frames;
    },
  },

  {
    id: "coin-change",
    tier: 4,
    title: "Fewest Coins",
    blurb: "Pay the exact amount with as few coins as you can.",
    fn: "coin_change",
    starter: `def coin_change(coins, amount):
    # Return the fewest coins that add up to exactly amount, or -1 if none can.
    pass
`,
    statement: `\`coins\` is a list of coin values, and you have an unlimited supply of each one. Return the **fewest coins** that add up to exactly \`amount\`.

- You can use the same coin value as many times as you like.
- If \`amount\` is 0 the answer is 0, because no coins are needed.
- If no combination of coins adds up to exactly \`amount\`, return \`-1\`.

The answer is a count of coins, not the coins themselves.

Two shortcuts look tempting and both fail. Always grabbing the biggest coin that fits can give the wrong count. Trying every possible combination takes far too long once the amount is in the thousands.`,
    examples: [
      { call: "coin_change([1, 5, 10, 25], 30)", result: "2", why: "25 + 5." },
      { call: "coin_change([1, 3, 4], 6)", result: "2", why: "3 + 3. Starting with the 4 needs three coins: 4 + 1 + 1." },
      { call: "coin_change([5, 10], 3)", result: "-1", why: "Every coin is bigger than 3." },
    ],
    constraints: ["1 <= len(coins) <= 12", "1 <= coins[i] <= 10,000, all different, in no particular order", "0 <= amount <= 10,000"],
    tests: [
      { args: [[1, 5, 10, 25], 30], expected: 2, label: "everyday coins" },
      { args: [[1, 3, 4], 6], expected: 2, label: "biggest coin first gives 3, the best is 2" },
      { args: [[5, 10], 3], expected: -1, label: "an amount no coins can make" },
      { args: [[1, 2, 5], 0], expected: 0, label: "amount 0 needs no coins", hidden: true },
      { args: [[7], 49], expected: 7, label: "one coin value that fits exactly", hidden: true },
      { args: [[7], 50], expected: -1, label: "one coin value that does not fit", hidden: true },
      { args: [[10, 5, 2], 13], expected: 5, label: "biggest coin first hits a dead end", hidden: true },
      { args: [[9, 6, 5, 1], 11], expected: 2, label: "coins given largest first", hidden: true },
      {
        args: [[83, 127, 211, 307, 401, 499, 593, 677], 9973],
        expected: 17,
        label: "an amount near 10,000, too big for plain recursion",
        hidden: true,
      },
    ],
    parSeconds: 900,
    pattern: "dp",
    hints: {
      nudge:
        "The fewest coins for an amount is one more than the fewest coins for some smaller amount: the one left after taking away a single coin. If you already knew the answer for every smaller amount, each new one would be quick.",
      blueprint: [
        "Make a table with one slot for every amount from 0 up to the target. Slot a will hold the fewest coins that make exactly a.",
        "Slot 0 is 0. Fill every other slot with a marker that means cannot be made, such as a number bigger than any real answer.",
        "Work upward from amount 1. For each amount, try every coin that is not bigger than it.",
        "For each such coin, look at the slot for the amount minus the coin. If that smaller amount can be made, one more coin makes this one. Keep the smallest count you find.",
        "At the end, read the slot for the target. If it still holds the marker, return -1.",
        "Do not write a plain function that calls itself once for every coin. It solves the same smaller amounts over and over and will not finish on a large amount.",
      ],
    },
    debrief: {
      summary:
        "Any way of paying an amount ends with some last coin, and what comes before that coin must be the cheapest way to pay the smaller amount. So each slot depends only on slots below it, and filling them in order means every lookup is already answered. Greedy fails because the biggest coin can leave a remainder that is awkward to make.",
      time: "O(amount * number of coins)",
      space: "O(amount)",
      interviewTip:
        "Open with a tiny case where biggest-first fails, such as coins 1, 3, 4 and amount 6. It shows you know why greedy is out before anyone asks. Then say in one sentence what a table slot means before you write any code.",
    },
    demo: () => {
      const film = new Film();
      const coins = [1, 3, 4];
      const amount = 6;
      // Every way to pay, biggest coins first, counting each mix of coins once.
      const ways: number[][] = [];
      const bigFirst = [...coins].sort((a, b) => b - a);
      const build = (left: number, cap: number, used: number[]) => {
        if (left === 0) {
          ways.push(used);
          return;
        }
        for (const c of bigFirst) {
          if (c <= left && c <= cap) build(left - c, c, [...used, c]);
        }
      };
      build(amount, Infinity, []);
      film.add(
        `You have as many coins as you like of each value: ${listOf(coins)}. The job is to pay exactly ${amount} using as few coins as possible.`,
        cells(coins, { label: "coin values" }),
        text("amount", amount),
      );
      let best = ways[0];
      ways.forEach((way, k) => {
        const better = way.length < best.length;
        if (better) best = way;
        const sum = way.join(" + ");
        film.add(
          k === 0
            ? `Grab the biggest coin first and you get ${sum}. That is ${way.length} coins.`
            : better
              ? `${sum} also makes ${amount}, with only ${way.length} coins. Fewer is better.`
              : `${sum} makes ${amount} too, but it takes ${way.length} coins.`,
          cells(coins, { label: "coin values" }),
          text("amount", amount),
          cells(way, { label: "one way to pay", tones: tone(span(0, way.length - 1), way === best ? "lit" : "dim") }),
          text("coins used", way.length, way === best ? "lit" : undefined),
        );
      });
      film.add(
        `Nothing beats ${best.length} coins, so the answer is ${best.length}. You return the count, not the coins.`,
        cells(coins, { label: "coin values" }),
        text("amount", amount),
        cells(best, { label: "best way to pay", tones: tone(span(0, best.length - 1), "good") }),
        text("answer", best.length, "good"),
      );
      film.add(
        "Sometimes no combination works. Coins of 5 and 10 can never add up to exactly 3. When that happens the answer is -1.",
        cells([5, 10], { label: "coin values" }),
        text("amount", 3),
        text("answer", fewestCoins([5, 10], 3)[3] ?? -1, "hot"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const coins = [1, 3, 4];
      const amount = 6;
      const table: (number | null)[] = [0];
      for (let a = 1; a <= amount; a++) table.push(null);
      const slots = (tones: Record<number, Tone>, a?: number) =>
        cells(
          table.map((v) => (v === null ? "?" : v)),
          { label: "fewest coins for each amount", index: true, tones, ...(a === undefined ? {} : { pointers: { a } }) },
        );
      film.add(
        `Make one slot for every amount from 0 up to the target, ${amount}. Each slot will hold the fewest coins that make that amount. Amount 0 needs 0 coins. The rest are not known yet.`,
        slots({ 0: "good" }),
        cells(coins, { label: "coin values" }),
      );
      for (let a = 1; a <= amount; a++) {
        const options = coins.filter((c) => c <= a).map((c) => ({ coin: c, left: a - c, need: table[a - c] }));
        const usable = options.filter((o): o is { coin: number; left: number; need: number } => o.need !== null);
        const coinTones: Record<number, Tone> = {};
        coins.forEach((c, k) => (coinTones[k] = c <= a ? "lit" : "dim"));
        const said = (need: number | null) => (need === null ? "cannot be made" : `needs ${plural(need, "coin")}`);
        film.add(
          options.length === 1
            ? `Amount ${a}. Only the ${options[0].coin} coin fits. Take it away and ${options[0].left} is left, which ${said(options[0].need)}.`
            : `Amount ${a}. ${options.map((o) => `Take away a ${o.coin} and ${o.left} is left, which ${said(o.need)}.`).join(" ")}`,
          slots({ ...tone(options.map((o) => o.left), "cool"), [a]: "lit" }, a),
          cells(coins, { label: "coin values", tones: coinTones }),
        );
        if (usable.length === 0) continue;
        let pick = usable[0];
        for (const o of usable) if (o.need < pick.need) pick = o;
        table[a] = pick.need + 1;
        film.add(
          options.length === 1
            ? `${plural(pick.need, "coin")} for what is left, plus the one taken away, makes ${table[a]}. Write ${table[a]} in slot ${a}.`
            : `The cheapest leftover is ${pick.left}, at ${plural(pick.need, "coin")}. Add the ${pick.coin} that was taken away and amount ${a} costs ${pick.need + 1}. Write ${pick.need + 1} in slot ${a}.`,
          slots({ [pick.left]: "cool", [a]: "good" }, a),
          cells(coins, { label: "coin values", tones: { [coins.indexOf(pick.coin)]: "good" } }),
        );
      }
      // What grabbing the biggest coin first would have paid, for the comparison.
      const greedy: number[] = [];
      let left = amount;
      for (const c of [...coins].sort((x, y) => y - x)) {
        while (c <= left) {
          greedy.push(c);
          left -= c;
        }
      }
      film.add(
        `Slot ${amount} holds ${table[amount]}, so the answer is ${table[amount]}. Biggest coin first would have paid ${greedy.join(" + ")}, which is ${greedy.length} coins. The table wins because it compared every choice of last coin.`,
        slots({ [amount]: "good" }),
        cells(coins, { label: "coin values" }),
      );
      const other = [3, 5];
      const stuck = fewestCoins(other, 7);
      const blanks = span(0, 7).filter((a) => stuck[a] === null);
      film.add(
        `Some amounts cannot be made at all. With coins ${listOf(other)}, slots ${listOf(blanks)} never get a number. If the target slot is still empty at the end, the answer is -1.`,
        cells(
          stuck.map((v) => (v === null ? "no" : v)),
          { label: "another input: fewest coins for each amount", index: true, tones: tone(blanks, "hot") },
        ),
        cells(other, { label: "coin values" }),
      );
      return film.frames;
    },
  },

  {
    id: "longest-increasing-subsequence",
    tier: 4,
    title: "Longest Increasing Subsequence",
    blurb: "Skip numbers freely. How long can you keep climbing?",
    fn: "lis_length",
    starter: `def lis_length(nums):
    # Return the length of the longest strictly increasing subsequence of nums.
    pass
`,
    statement: `A **subsequence** is what is left when you cross out any items of a list (possibly none) and keep the rest in their original order. The items you keep do not have to be next to each other.

Return the length of the longest subsequence of \`nums\` that is **strictly increasing**: every kept number is bigger than the kept number before it. Equal numbers do not count as increasing.

- Return a whole number: the length, not the subsequence itself.
- An empty list gives 0.
- Any list with at least one number gives at least 1, because a single number is an increasing subsequence on its own.

Watch the clock on the big inputs. Trying every way of crossing numbers out doubles the work with each extra number, and the longest list has 2,000 of them.`,
    examples: [
      { call: "lis_length([3, 10, 4, 5, 1, 8, 2])", result: "4", why: "Keep 3, 4, 5, 8." },
      { call: "lis_length([7, 7, 7, 7])", result: "1", why: "Equal numbers are not increasing." },
      { call: "lis_length([5, 4, 3, 2, 1])", result: "1" },
    ],
    constraints: ["0 <= len(nums) <= 2,000", "-1,000,000 <= nums[i] <= 1,000,000", "nums can contain repeats."],
    tests: [
      { args: [[3, 10, 4, 5, 1, 8, 2]], expected: 4, label: "skips the numbers that get in the way" },
      { args: [[5, 4, 3, 2, 1]], expected: 1, label: "strictly decreasing" },
      { args: [[7, 7, 7, 7]], expected: 1, label: "all equal, and equal is not increasing" },
      { args: [[]], expected: 0, label: "an empty list", hidden: true },
      { args: [[42]], expected: 1, label: "a single number", hidden: true },
      { args: [[1, 2, 3, 4, 5, 6]], expected: 6, label: "already increasing", hidden: true },
      { args: [[1, 9, 2, 3, 4, 0]], expected: 4, label: "skips an early big number and ends before the last one", hidden: true },
      { args: [[-5, -9, -2, -2, 0, -1, 3]], expected: 4, label: "negative numbers with a repeat", hidden: true },
      {
        argsPy: "([(i * 7919 + (i * i) % 101) % 10007 for i in range(1800)],)",
        expected: 43,
        label: "1,800 numbers, far too many to try every subsequence",
        hidden: true,
      },
    ],
    parSeconds: 900,
    pattern: "dp",
    hints: {
      nudge:
        "Ask a smaller question about every number: what is the longest increasing subsequence that ends exactly here? That answer depends only on the numbers before it.",
      blueprint: [
        "If the list is empty, return 0.",
        "Make a table the same length as the list. Slot i will hold the length of the longest increasing subsequence that ends with nums[i]. Start every slot at 1, since each number is a subsequence by itself.",
        "Go through the numbers from left to right. For each one, look back at every earlier number.",
        "When an earlier number is strictly smaller, the current number can go on the end of that number's best subsequence. That gives a length of the earlier slot plus 1. Keep the largest such length in the current slot.",
        "The best subsequence can end anywhere, so return the largest value in the table, not the last one.",
      ],
    },
    debrief: {
      summary:
        "Every increasing subsequence ends at some number, and the part before that number is itself the best subsequence ending at a smaller, earlier number. So one slot per number, filled left to right from the slots before it, covers every possibility without listing any. Two nested loops replace an exponential number of subsequences.",
      time: "O(n^2)",
      space: "O(n)",
      interviewTip:
        "Define the table slot out loud first: the longest increasing subsequence that ends exactly at this index. A vaguer definition is where most wrong answers start. Then mention that an O(n log n) version exists, using binary search over the smallest tail for each length, in case they want to go further.",
    },
    demo: () => {
      const film = new Film();
      const nums = [3, 10, 4, 5, 1, 8, 2];
      const n = nums.length;
      // Find one longest increasing subsequence, so the last frame can show a true answer.
      const best = nums.map(() => 1);
      const prev = nums.map(() => -1);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < i; j++) {
          if (nums[j] < nums[i] && best[j] + 1 > best[i]) {
            best[i] = best[j] + 1;
            prev[i] = j;
          }
        }
      }
      const longest: number[] = [];
      for (let k = best.indexOf(Math.max(...best)); k !== -1; k = prev[k]) longest.unshift(k);
      film.add(
        "Cross out any numbers you like and keep the rest in their original order. What is left is called a subsequence.",
        cells(nums, { label: "nums", index: true }),
      );
      const picks = [[0, 1], [1, 2, 3], [0, 2, 3], longest];
      picks.forEach((pick, k) => {
        const kept = pick.map((p) => nums[p]);
        const breakAt = pick.findIndex((p, x) => x > 0 && nums[p] <= nums[pick[x - 1]]);
        const rising = breakAt === -1;
        const isLast = k === picks.length - 1;
        const note = !rising
          ? `Keep ${listOf(kept)}. The step from ${nums[pick[breakAt - 1]]} to ${nums[pick[breakAt]]} does not go up, so this is not increasing and does not count.`
          : isLast
            ? `Keep ${listOf(kept)}. That is ${kept.length} numbers, each bigger than the one before. No increasing subsequence here is longer.`
            : `Keep ${listOf(kept)}. Each kept number is bigger than the one before, so this is an increasing subsequence of length ${kept.length}.`;
        const tones: Record<number, Tone> = tone(span(0, n - 1), "dim");
        pick.forEach((p) => (tones[p] = !rising ? "hot" : isLast ? "good" : "lit"));
        film.add(
          note,
          cells(nums, { label: "nums", index: true, tones }),
          text("kept", kept.join(", "), rising ? undefined : "hot"),
          text("length", rising ? kept.length : "does not count", !rising ? "hot" : isLast ? "good" : undefined),
        );
      });
      film.add(
        `The answer is that length, ${longest.length}. You return the number, not the subsequence.`,
        cells(nums, { label: "nums", index: true, tones: tone(longest, "good") }),
        text("answer", longest.length, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [3, 10, 4, 5, 1, 8, 2];
      const best = nums.map(() => 1);
      const numsRow = (tones: Record<number, Tone>, i?: number) =>
        cells(nums, { label: "nums", index: true, tones, ...(i === undefined ? {} : { pointers: { i } }) });
      const slots = (tones: Record<number, Tone>) => cells(best, { label: "longest increasing subsequence ending here", tones });
      const biggest = (t?: Tone) => text("biggest slot so far", Math.max(...best), t);
      film.add(
        "Give every number a slot. It will hold the length of the longest increasing subsequence that ends exactly at that number. Every slot starts at 1: the number by itself.",
        numsRow({}),
        slots({}),
        biggest(),
      );
      for (let i = 0; i < nums.length; i++) {
        const earlier = tone(span(0, i - 1), "dim");
        const smaller = span(0, i - 1).filter((j) => nums[j] < nums[i]);
        if (smaller.length === 0) {
          film.add(
            i === 0
              ? `${nums[i]} is the first number. Nothing comes before it, so its slot stays 1.`
              : `Look at ${nums[i]}. No earlier number is smaller, so it cannot follow any of them. It can only start a new subsequence, and its slot stays 1.`,
            numsRow({ ...earlier, [i]: "lit" }, i),
            slots({ [i]: "good" }),
            biggest(),
          );
          continue;
        }
        film.add(
          smaller.length === 1
            ? `Look at ${nums[i]}. The only earlier number smaller than it is ${nums[smaller[0]]}, whose slot holds ${best[smaller[0]]}.`
            : `Look at ${nums[i]}. The earlier numbers smaller than it are ${listOf(smaller.map((j) => nums[j]))}. Their slots hold ${listOf(smaller.map((j) => best[j]))}.`,
          numsRow({ ...earlier, ...tone(smaller, "cool"), [i]: "lit" }, i),
          slots({ ...tone(smaller, "cool"), [i]: "lit" }),
          biggest(),
        );
        let from = smaller[0];
        for (const j of smaller) if (best[j] > best[from]) from = j;
        best[i] = best[from] + 1;
        film.add(
          `${smaller.length === 1 ? "" : `The biggest of those slots is ${best[from]}, under ${nums[from]}. `}Put ${nums[i]} after ${nums[from]} and the subsequence has length ${best[from]} + 1 = ${best[i]}. Write ${best[i]} in the slot.`,
          numsRow({ ...earlier, [from]: "cool", [i]: "lit" }, i),
          slots({ [from]: "cool", [i]: "good" }),
          biggest(),
        );
      }
      const top = Math.max(...best);
      film.add(
        `The table is full. The longest subsequence can end anywhere, so the answer is the biggest slot, ${top}. The last slot holds only ${best[best.length - 1]}.`,
        numsRow({}),
        slots({ [best.indexOf(top)]: "good", [best.length - 1]: "hot" }),
        biggest("good"),
      );
      return film.frames;
    },
  },

  {
    id: "daily-temperatures",
    tier: 4,
    title: "Days Until Warmer",
    blurb: "For every day, how long until it gets warmer?",
    fn: "days_until_warmer",
    starter: `def days_until_warmer(temps):
    # Return a list: for each day, how many days until a warmer one (0 if never).
    pass
`,
    statement: `\`temps\` holds one temperature per day, in order. For each day, work out how many days you have to wait until a **warmer** day arrives.

Return a list the same length as \`temps\`. Item \`i\` is the number of days from day \`i\` to the first later day with a strictly higher temperature.

- If the very next day is warmer, the wait is 1.
- A day with the same temperature is **not** warmer. Keep waiting.
- If no later day is warmer, the wait is 0. The last day is always 0.
- An empty list gives an empty list.

Watch the clock on the big inputs. Looking ahead from every day, one day at a time, is far too slow when a long cold stretch has to be scanned again and again.`,
    examples: [
      {
        call: "days_until_warmer([4, 6, 3, 2, 8, 5])",
        result: "[1, 3, 2, 1, 0, 0]",
        why: "Day 1, at 6, waits 3 days for the 8. Nothing after the 8 is warmer than it.",
      },
      { call: "days_until_warmer([7, 7, 9])", result: "[2, 1, 0]", why: "The second 7 is not warmer than the first." },
      { call: "days_until_warmer([9, 6, 3])", result: "[0, 0, 0]" },
    ],
    constraints: ["0 <= len(temps) <= 100,000", "-100 <= temps[i] <= 150, whole numbers"],
    tests: [
      { args: [[4, 6, 3, 2, 8, 5]], expected: [1, 3, 2, 1, 0, 0], label: "a mixed week" },
      { args: [[9, 7, 5, 3]], expected: [0, 0, 0, 0], label: "always falling, so no day gets a warmer one" },
      { args: [[2, 4, 6, 8]], expected: [1, 1, 1, 0], label: "always rising" },
      { args: [[5]], expected: [0], label: "a single day", hidden: true },
      { args: [[7, 7, 7]], expected: [0, 0, 0], label: "equal temperatures are not warmer", hidden: true },
      { args: [[7, 7, 9]], expected: [2, 1, 0], label: "two equal days wait for the same warmer day", hidden: true },
      { args: [[-5, -10, -3, 0, -3, 2]], expected: [2, 1, 1, 2, 1, 0], label: "temperatures below zero", hidden: true },
      { args: [[]], expected: [], label: "an empty list", hidden: true },
      {
        // 99,999 days that never get warmer (120 down to 1 in long flat steps), then one hot day.
        // Every day's first warmer day is the last one.
        argsPy: "([120 - i // 834 for i in range(99999)] + [121],)",
        expectedPy: "[99999 - i for i in range(99999)] + [0]",
        label: "100,000 days: a long cooling stretch, then one hot day",
        hidden: true,
      },
    ],
    parSeconds: 780,
    pattern: "stack",
    hints: {
      nudge:
        "Walk forward and keep a list of the days that are still waiting. When a warm day arrives it settles the most recent waiting days first, and it can settle several of them at once.",
      blueprint: [
        "Make the answer list, filled with 0. Days that never see a warmer day will simply keep their 0.",
        "Keep a stack of day numbers that are still waiting for a warmer day. It starts empty.",
        "Go through the days in order. Look at the day on top of the stack. If today is strictly warmer than it, that day's wait is over: pop it, and store today's day number minus its day number as its answer.",
        "Repeat that check until the stack is empty or the day on top is at least as warm as today.",
        "Then push today onto the stack and move to the next day.",
        "When the days run out, whatever is still on the stack never got a warmer day. Those answers are already 0.",
      ],
    },
    debrief: {
      summary:
        "The waiting days on the stack always run from warmest at the bottom to coolest on top, because any cooler day underneath would already have been settled. So a new day only ever needs to compare with the top, and each day is pushed once and popped at most once.",
      time: "O(n)",
      space: "O(n)",
      interviewTip:
        "Use the name monotonic stack, then explain it in plain words: it holds the unanswered days, coolest on top. The while loop inside the for loop looks like O(n^2), so be ready to say why it is not: each day is popped at most once.",
    },
    demo: () => {
      const film = new Film();
      const temps = [4, 6, 3, 3, 8, 5];
      const n = temps.length;
      const wait: (number | string)[] = temps.map(() => "?");
      film.add(
        "Each bar is one day's temperature, in order. For every day the question is the same: how many days until a warmer one?",
        bars(temps, { label: "temps" }),
        cells(wait, { label: "days to wait", index: true }),
      );
      for (let day = 0; day < n; day++) {
        let warmer = -1;
        for (let j = day + 1; j < n; j++) {
          if (temps[j] > temps[day]) {
            warmer = j;
            break;
          }
        }
        wait[day] = warmer === -1 ? 0 : warmer - day;
        const passed = span(day + 1, (warmer === -1 ? n : warmer) - 1);
        const same = passed.find((j) => temps[j] === temps[day]);
        const tones: Record<number, Tone> = { ...tone(passed, "dim"), [day]: "lit" };
        if (warmer !== -1) tones[warmer] = "good";
        const equalNote = same === undefined ? "" : ` Day ${same} is also ${temps[same]}, and equal does not count as warmer.`;
        const note =
          warmer !== -1
            ? `Day ${day} is ${temps[day]}.${equalNote} The first warmer day after it is day ${warmer}, at ${temps[warmer]}. That is a wait of ${plural(warmer - day, "day")}.`
            : day === n - 1
              ? `Day ${day} is the last day. Nothing comes after it, so its wait is 0.`
              : `Day ${day} is ${temps[day]}.${equalNote} No later day is warmer, so its wait is 0.`;
        film.add(
          note,
          bars(temps, { label: "temps", tones, pointers: { day } }),
          cells(wait, { label: "days to wait", index: true, tones: { [day]: "good" } }),
        );
      }
      film.add(
        "One wait per day, in the same order as the days. That list is the answer.",
        bars(temps, { label: "temps" }),
        cells(wait, { label: "days to wait", index: true, tones: tone(span(0, n - 1), "good") }),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const temps = [5, 3, 2, 6, 4, 7];
      const wait = temps.map(() => 0);
      const stack: number[] = [];
      const settled: number[] = [];
      let orderShown = false;
      const picture = (day: number | null, extra: Record<number, Tone> = {}) => [
        bars(temps, {
          label: "temps",
          tones: { ...tone(settled, "good"), ...tone(stack, "cool"), ...extra },
          ...(day === null ? {} : { pointers: { day } }),
        }),
        cells(stack, { label: "stack: days still waiting, newest on the right" }),
        cells(wait, { label: "answer", index: true, tones: tone(settled, "good") }),
      ];
      film.add(
        "Walk through the days once. Keep a stack of days that are still waiting for a warmer day. Every answer starts at 0.",
        ...picture(null),
      );
      temps.forEach((t, day) => {
        let popped = 0;
        while (stack.length && temps[stack[stack.length - 1]] < t) {
          const top = stack.pop()!;
          wait[top] = day - top;
          settled.push(top);
          popped++;
          film.add(
            popped === 1
              ? `Day ${day} is ${t}, warmer than day ${top} on top of the stack, which is ${temps[top]}. Day ${top} has waited ${plural(day - top, "day")}. Write that down and take it off the stack.`
              : `Now day ${top} is on top, at ${temps[top]}. Today's ${t} beats that too. Day ${top} has waited ${plural(day - top, "day")}. Write it down and take it off.`,
            ...picture(day, { [day]: "lit" }),
          );
        }
        const top = stack.length ? stack[stack.length - 1] : null;
        const note =
          top !== null
            ? popped
              ? `Day ${top} on top is ${temps[top]}, which is not cooler than ${t}, so the settling stops. Day ${day} joins the stack to wait its turn.`
              : stack.length >= 2 && !orderShown
                ? `Day ${day} is ${t}. Day ${top} on top is ${temps[top]}, not cooler, so day ${day} joins the stack too. Notice the waiting days run from warmest at the bottom to coolest on top.`
                : `Day ${day} is ${t}. Day ${top} on top of the stack is ${temps[top]}, which is not cooler, so today settles nothing. Day ${day} joins the stack to wait.`
            : popped
              ? `The stack is empty now. Day ${day} goes on it to wait for a warmer day of its own.`
              : `Day ${day} is ${t}. Nobody is waiting yet, so there is nothing to settle. Day ${day} goes on the stack.`;
        if (top !== null && !popped && stack.length >= 2) orderShown = true;
        stack.push(day);
        film.add(note, ...picture(day, { [day]: "lit" }));
      });
      film.add(
        `The days have run out. ${stack.length === 1 ? `Day ${stack[0]} is` : `Days ${listOf(stack)} are`} still on the stack. No warmer day ever came, so ${stack.length === 1 ? "its answer stays" : "their answers stay"} 0.`,
        ...picture(null, tone(stack, "dim")),
      );
      return film.frames;
    },
  },
];
