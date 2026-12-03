import type { Level } from "../types";
import { Film, cells, grid, text, tone, span, type Tone } from "@/lib/viz";

/** Side table: binary search. The plain search is on the main table; these are the variations. */

/** Tones every index of a row of `n` cells that lies outside lo..hi as out of play. */
function dimOutside(n: number, lo: number, hi: number): Record<number, Tone> {
  return tone(
    span(0, n - 1).filter((k) => k < lo || k > hi),
    "dim",
  );
}

/** Where `target` would go in the sorted list `nums`: the first position holding something at least as big. */
function insertSpot(nums: number[], target: number): number {
  const k = nums.findIndex((v) => v >= target);
  return k < 0 ? nums.length : k;
}

type HalvingLook = { lo: number; hi: number; mid: number };

/** The plain halving search, recording every look. Returns where lo and hi ended and the hit, or -1. */
function halving(nums: number[], target: number) {
  const looks: HalvingLook[] = [];
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    looks.push({ lo, hi, mid });
    if (nums[mid] === target) return { looks, lo, hi, found: mid };
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return { looks, lo, hi, found: -1 };
}

/** Whole-number square root of a big number, by halving, so the demo's big example is computed, not typed. */
function bigIsqrt(n: bigint): bigint {
  let lo = BigInt(0);
  let hi = n;
  while (lo < hi) {
    const mid = (lo + hi + BigInt(1)) / BigInt(2);
    if (mid * mid <= n) lo = mid;
    else hi = mid - BigInt(1);
  }
  return lo;
}

const commas = (v: number | bigint) => v.toLocaleString("en-US");

/** Packs crates into trips in line order, each trip as full as the limit allows. */
function packTrips(weights: number[], limit: number): number[][] {
  const trips: number[][] = [[]];
  let load = 0;
  for (const w of weights) {
    if (load + w > limit) {
      trips.push([]);
      load = 0;
    }
    trips[trips.length - 1].push(w);
    load += w;
  }
  return trips;
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** The trips of a packing as grid rows, padded so every row is as long as the longest. */
function tripRows(trips: number[][]) {
  const width = Math.max(...trips.map((t) => t.length));
  return trips.map((t) => [...t, ...Array<string>(width - t.length).fill("")]);
}

/** Grid tones for every filled cell of a packing. */
function tripTones(trips: number[][], t: Tone): Record<string, Tone> {
  const out: Record<string, Tone> = {};
  trips.forEach((trip, r) => trip.forEach((_, c) => (out[`${r},${c}`] = t)));
  return out;
}

type RotatedLook = {
  lo: number;
  hi: number;
  mid: number;
  /** Which side of mid runs in sorted order: lo..mid, or mid..hi. */
  sortedLo: number;
  sortedHi: number;
  /** Whether the target lies inside the sorted side's range of values. */
  inside: boolean;
};

/** The rotated search, recording each look and which half it judged to be sorted. */
function rotatedSearch(nums: number[], target: number) {
  const looks: RotatedLook[] = [];
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (nums[mid] === target) {
      looks.push({ lo, hi, mid, sortedLo: mid, sortedHi: mid, inside: true });
      return { looks, found: mid };
    }
    if (nums[lo] <= nums[mid]) {
      const inside = nums[lo] <= target && target < nums[mid];
      looks.push({ lo, hi, mid, sortedLo: lo, sortedHi: mid, inside });
      if (inside) hi = mid - 1;
      else lo = mid + 1;
    } else {
      const inside = nums[mid] < target && target <= nums[hi];
      looks.push({ lo, hi, mid, sortedLo: mid, sortedHi: hi, inside });
      if (inside) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return { looks, found: -1 };
}

type Cut = {
  lo: number;
  hi: number;
  /** How many of the lower half come from a, and from b. */
  i: number;
  j: number;
  aLeft: number;
  aRight: number;
  bLeft: number;
  bRight: number;
  verdict: "too many from a" | "too few from a" | "right";
};

/** The median search over cuts of the shorter list `a`, recording every cut it tries. */
function cutSearch(a: number[], b: number[]) {
  const half = Math.floor((a.length + b.length + 1) / 2);
  const cuts: Cut[] = [];
  let lo = 0;
  let hi = a.length;
  while (lo <= hi) {
    const i = Math.floor((lo + hi) / 2);
    const j = half - i;
    const aLeft = i > 0 ? a[i - 1] : -Infinity;
    const aRight = i < a.length ? a[i] : Infinity;
    const bLeft = j > 0 ? b[j - 1] : -Infinity;
    const bRight = j < b.length ? b[j] : Infinity;
    const verdict = aLeft > bRight ? "too many from a" : bLeft > aRight ? "too few from a" : "right";
    cuts.push({ lo, hi, i, j, aLeft, aRight, bLeft, bRight, verdict });
    if (verdict === "right") break;
    if (verdict === "too many from a") hi = i - 1;
    else lo = i + 1;
  }
  const last = cuts[cuts.length - 1];
  const lowMax = Math.max(last.aLeft, last.bLeft);
  const highMin = Math.min(last.aRight, last.bRight);
  const median = (a.length + b.length) % 2 ? lowMax : (lowMax + highMin) / 2;
  return { half, cuts, lowMax, highMin, median };
}

/** A float the way Python prints it: 6.0, 6.5. */
const asFloat = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(v));

export const search: Level[] = [
  {
    id: "insert-position",
    tier: 2,
    table: "search",
    prep: ["lists", "conditionals", "big-o"],
    title: "Insert Position",
    blurb: "Find where a number sits in a sorted list, or where it would go.",
    fn: "search_insert",
    starter: `def search_insert(nums, target):
    # Return the position of target, or the position where it would be inserted.
    pass
`,
    statement: `\`nums\` is a list of whole numbers sorted from smallest to largest, with no repeats. \`target\` is a whole number.

- If \`target\` is in the list, return its position.
- If it is not, return the position it would take if you put it into the list so the list stayed sorted. Everything from that position onward would shift one place to the right.

Positions count from zero. A target smaller than every item belongs at position \`0\`. A target bigger than every item belongs at the end, at position \`len(nums)\`. For an empty list the answer is \`0\`.

You only return the position. The list itself does not change.`,
    examples: [
      { call: "search_insert([3, 6, 9, 14, 20], 14)", result: "3" },
      { call: "search_insert([3, 6, 9, 14, 20], 10)", result: "3", why: "10 belongs between 9 and 14. It would take position 3 and push 14 along." },
      { call: "search_insert([3, 6, 9, 14, 20], 25)", result: "5", why: "Bigger than everything, so it goes at the end." },
    ],
    constraints: [
      "0 <= len(nums) <= 300,000",
      "nums is sorted in increasing order and has no repeated values.",
      "-1,000,000,000 <= nums[i] <= 1,000,000,000, and the same for target",
      "Aim for O(log n) time.",
    ],
    tests: [
      { args: [[3, 6, 9, 14, 20], 14], expected: 3, label: "the target is in the list" },
      { args: [[3, 6, 9, 14, 20], 10], expected: 3, label: "the target falls in a gap" },
      { args: [[3, 6, 9, 14, 20], 25], expected: 5, label: "bigger than everything" },
      { args: [[3, 6, 9, 14, 20], 1], expected: 0, label: "smaller than everything", hidden: true },
      { args: [[], 7], expected: 0, label: "the empty list", hidden: true },
      { args: [[5], 5], expected: 0, label: "one item that matches", hidden: true },
      { args: [[5], 8], expected: 1, label: "one item, the target is bigger", hidden: true },
      { args: [[-12, -7, -3, 0, 4], -5], expected: 2, label: "negative numbers", hidden: true },
      {
        // Every fourth number from -600,000 up. 2 is missing; it belongs right before 4.
        argsPy: "(list(range(-600000, 600000, 4)), 2)",
        expectedPy: "(4 + 600000) // 4",
        label: "300,000 items, the target is missing",
        hidden: true,
      },
    ],
    parSeconds: 300,
    pattern: "binarysearch",
    hints: {
      nudge: "A search that fails still learns something: every item it ruled out on the left is smaller than the target, and every item it ruled out on the right is bigger. Where is the gap between those two groups when the search gives up?",
      blueprint: [
        "Keep two positions, lo and hi, around the part of the list where the target could still be. Start with the whole list.",
        "While lo has not passed hi, look at the item halfway between them. If it is the target, return its position.",
        "If the middle item is smaller than the target, move lo to one past the middle. If it is bigger, move hi to one before the middle.",
        "Throughout, everything left of lo is smaller than the target and everything right of hi is bigger.",
        "When lo passes hi, those two groups meet, and lo is the first position holding something bigger. That is where the target belongs, so return lo instead of -1.",
        "An empty list never enters the loop and lo is still 0, so it needs no special case.",
      ],
    },
    debrief: {
      summary:
        "This is the plain halving search with a better ending. Each step keeps a promise: items left of lo are smaller than the target, and items right of hi are bigger. When the range runs out, lo sits on the border between those two groups, which is exactly the insert position.",
      time: "O(log n)",
      space: "O(1)",
      interviewTip:
        "State the promise lo and hi keep, then use it to explain why returning lo is right. Test it out loud on a target smaller than everything (0) and bigger than everything (len(nums)). It is worth mentioning that Python's bisect.bisect_left gives the same answer, then write the loop, since that is what is being tested.",
    },
    demo: () => {
      const film = new Film();
      const nums = [3, 6, 9, 14, 20];
      const row = (tones: Record<number, Tone> = {}) => cells(nums, { label: "nums", index: true, tones });
      film.add("A sorted list with no repeats, and a target. When the target is in the list, the answer is its position.", row(), text("target", 14));
      const at = insertSpot(nums, 14);
      film.add(`14 is at position ${at}, counting from zero. The answer is ${at}.`, row({ [at]: "good" }), text("target", 14), text("answer", at, "good"));
      const gap = insertSpot(nums, 10);
      film.add(
        `Now the target is 10. It is not in the list. Sorted order says it belongs between ${nums[gap - 1]} and ${nums[gap]}.`,
        row({ [gap - 1]: "cool", [gap]: "cool" }),
        text("target", 10),
      );
      const placed = [...nums.slice(0, gap), 10, ...nums.slice(gap)];
      film.add(
        `Put there, 10 would take position ${gap}, and ${nums[gap]} would shift one place right. The answer is ${gap}. You only report the position: the list does not change.`,
        cells(placed, { label: "nums, if 10 were put in", index: true, tones: { [gap]: "good", ...tone(span(gap + 1, placed.length - 1), "cool") } }),
        text("target", 10),
        text("answer", gap, "good"),
      );
      const low = 1;
      film.add(
        `A target smaller than everything, like ${low}, goes in front of the first item. The answer is ${insertSpot(nums, low)}.`,
        cells([low, ...nums], { label: `nums, if ${low} were put in`, index: true, tones: { 0: "good" } }),
        text("target", low),
        text("answer", insertSpot(nums, low), "good"),
      );
      const high = 25;
      film.add(
        `A target bigger than everything, like ${high}, goes after the last item. That is position ${insertSpot(nums, high)}, one past the end, which is the length of the list.`,
        cells([...nums, high], { label: `nums, if ${high} were put in`, index: true, tones: { [nums.length]: "good" } }),
        text("target", high),
        text("answer", insertSpot(nums, high), "good"),
      );
      film.add("An empty list has exactly one place to put something: position 0.", cells([], { label: "nums", index: true }), text("target", 7), text("answer", insertSpot([], 7), "good"));
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [3, 6, 9, 14, 20, 27, 31, 40];
      const n = nums.length;
      const target = 22;
      const run = halving(nums, target);
      film.add(
        `lo and hi mark where ${target} could still be. Start with the whole list. This is the plain halving search. The only new part is what to return when it misses.`,
        cells(nums, { label: "nums", index: true, pointers: { lo: 0, hi: n - 1 } }),
        text("target", target),
      );
      for (const { lo, hi, mid } of run.looks) {
        const small = nums[mid] < target;
        film.add(
          small
            ? `The middle, position ${mid}, holds ${nums[mid]}. That is smaller than ${target}, and so is everything to its left. lo moves to ${mid + 1}.`
            : `The middle, position ${mid}, holds ${nums[mid]}. That is bigger than ${target}, and so is everything to its right. hi moves to ${mid - 1}.`,
          cells(nums, { label: "nums", index: true, pointers: { lo, mid, hi }, tones: { ...dimOutside(n, lo, hi), [mid]: "lit" } }),
          text("target", target),
        );
      }
      film.add(
        `Now lo (${run.lo}) has passed hi (${run.hi}). The range is empty, so ${target} is not in the list. A plain search would give up and return -1.`,
        cells(nums, { label: "nums", index: true, pointers: { lo: run.lo, hi: run.hi }, tones: dimOutside(n, run.lo, run.hi) }),
        text("target", target),
      );
      film.add(
        `But look at what was ruled out. Everything left of lo was too small and everything from lo on was too big. So lo sits exactly where ${target} belongs: position ${run.lo}. Return lo.`,
        cells(nums, { label: "nums", index: true, pointers: { lo: run.lo }, tones: { ...tone(span(0, run.lo - 1), "cool"), [run.lo]: "good" } }),
        text("target", target),
        text("answer", run.lo, "good"),
      );
      const high = halving(nums, 50);
      film.add(
        `Search for 50, bigger than everything. Every look finds the middle too small, so lo keeps moving right and stops at ${high.lo}, one past the end. That is the right answer too.`,
        cells(nums, { label: "nums", index: true, pointers: { lo: high.lo, hi: high.hi }, tones: tone(span(0, n - 1), "cool") }),
        text("target", 50),
        text("answer", high.lo, "good"),
      );
      const low = halving(nums, 1);
      film.add(
        `Search for 1, smaller than everything. Every look moves hi left, lo never moves, and the answer is ${low.lo}.`,
        cells(nums, { label: "nums", index: true, pointers: { lo: low.lo }, tones: { [low.lo]: "good" } }),
        text("target", 1),
        text("answer", low.lo, "good"),
      );
      const hit = halving(nums, 27);
      const last = hit.looks[hit.looks.length - 1];
      film.add(
        `When the target is in the list, the search lands on it before the range runs out, like the plain search. 27 is found at position ${hit.found} after ${hit.looks.length} looks.`,
        cells(nums, { label: "nums", index: true, pointers: { lo: last.lo, mid: last.mid, hi: last.hi }, tones: { ...dimOutside(n, last.mid, last.mid), [last.mid]: "good" } }),
        text("target", 27),
        text("answer", hit.found, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "integer-square-root",
    tier: 2,
    table: "search",
    prep: ["arithmetic", "loops", "big-o"],
    title: "Integer Square Root",
    blurb: "Find the biggest whole number whose square still fits under n.",
    fn: "int_sqrt",
    starter: `def int_sqrt(n):
    # Return the largest whole number r with r * r <= n.
    pass
`,
    statement: `\`n\` is a whole number, zero or more. Return the largest whole number \`r\` such that \`r * r\` is at most \`n\`.

That is the square root of \`n\` rounded **down**. For a perfect square like 49 the answer is the exact root, 7. For 50 it is still 7, because 8 * 8 = 64 is too big.

- \`n\` can be as large as 10**18, a 1 followed by eighteen zeros. The answer can then be as big as a billion.
- The answer must be exact for every \`n\`. A float square root such as \`n ** 0.5\` rounds once \`n\` gets this large, and can come out one too high.
- Counting up from 0 one number at a time gets the right answer, but at this size it runs out of time.`,
    examples: [
      { call: "int_sqrt(16)", result: "4" },
      { call: "int_sqrt(30)", result: "5", why: "5 * 5 = 25 fits under 30. 6 * 6 = 36 does not." },
      { call: "int_sqrt(0)", result: "0" },
    ],
    constraints: ["0 <= n <= 10**18", "Return an int.", "Aim for O(log n) time."],
    tests: [
      { args: [16], expected: 4, label: "a perfect square" },
      { args: [30], expected: 5, label: "between two squares" },
      { args: [0], expected: 0, label: "zero" },
      { args: [1], expected: 1, label: "one", hidden: true },
      { args: [2147395599], expected: 46339, label: "one less than a square", hidden: true },
      { argsPy: "(10**18,)", expectedPy: "10**9", label: "the largest n", hidden: true },
      // A float square root says 1,000,000,000 here, one too high.
      { argsPy: "(10**18 - 1,)", expectedPy: "10**9 - 1", label: "one less than the largest n", hidden: true },
      // Near 2**60 a float cannot tell this n from the perfect square above it.
      { argsPy: "((2**30 + 7) ** 2 - 1,)", expectedPy: "2**30 + 6", label: "one less than a huge perfect square", hidden: true },
      { argsPy: "((2**30 + 7) ** 2,)", expectedPy: "2**30 + 7", label: "a huge perfect square", hidden: true },
    ],
    parSeconds: 360,
    pattern: "binarysearch",
    hints: {
      nudge: "You can check any guess cheaply: square it and compare with n. And if one guess squared is too big, every bigger guess is too big as well. How few guesses can you get away with?",
      blueprint: [
        "The answer is somewhere from 0 to n. Keep lo and hi as the ends of the range still in play, and a variable for the best answer found so far.",
        "While lo has not passed hi, take the middle number, mid, and work out mid * mid.",
        "If mid * mid is at most n, mid is a valid answer. Record it, then look for a bigger one by moving lo to mid + 1.",
        "If mid * mid is bigger than n, mid and everything above it are too big. Move hi to mid - 1.",
        "When lo passes hi, return the best answer recorded. Use whole numbers throughout, (lo + hi) // 2 and never a float.",
      ],
    },
    debrief: {
      summary:
        "There is no list here: the search runs over the numbers 0 to n, looking for the last one that fits. That works because squares only grow, so every number up to the answer passes the test and every number after it fails, and one check at the middle rules out half the range. Even for n = 10**18 that is about 60 checks, and Python's whole numbers never lose precision.",
      time: "O(log n)",
      space: "O(1)",
      interviewTip:
        "Python has math.isqrt, which gives this answer directly, and it is worth saying you know it. Expect to be asked to write it anyway. Explain why a float square root is not safe for big numbers, then give the key sentence: the answer is the last number that passes a yes or no test, and that test flips only once.",
    },
    demo: () => {
      const film = new Film();
      const n = 30;
      const roots = span(0, 7);
      const squares = roots.map((r) => r * r);
      const fits = roots.filter((r) => r * r <= n);
      const answer = fits[fits.length - 1];
      film.add("You get a whole number n. Find the biggest whole number whose square is at most n.", text("n", n));
      film.add(
        `Here are the first few whole numbers and their squares. Squares up to ${n} are fine. Bigger ones are not.`,
        cells(roots, { label: "r" }),
        cells(squares, { label: "r * r", tones: { ...tone(fits, "good"), ...tone(span(answer + 1, roots.length - 1), "hot") } }),
        text("n", n),
      );
      film.add(
        `${answer} * ${answer} = ${answer * answer} fits under ${n}. ${answer + 1} * ${answer + 1} = ${(answer + 1) ** 2} does not. The answer is ${answer}.`,
        cells(roots, { label: "r", tones: { [answer]: "good", [answer + 1]: "hot" } }),
        cells(squares, { label: "r * r", tones: { [answer]: "good", [answer + 1]: "hot" } }),
        text("n", n),
        text("answer", answer, "good"),
      );
      film.add(
        "At most includes equal. For n = 36, 6 * 6 is exactly 36, so the answer is 6, the exact root.",
        cells(roots, { label: "r", tones: { 6: "good" } }),
        cells(squares, { label: "r * r", tones: { 6: "good", 7: "hot" } }),
        text("n", 36),
        text("answer", 6, "good"),
      );
      film.add(
        `The true square root of 35 is about ${Math.sqrt(35).toFixed(2)}. Always round down, never up: the answer is ${Math.floor(Math.sqrt(35))}.`,
        cells(roots, { label: "r", tones: { 5: "good", 6: "hot" } }),
        cells(squares, { label: "r * r", tones: { 5: "good", 6: "hot" } }),
        text("n", 35),
        text("answer", Math.floor(Math.sqrt(35)), "good"),
      );
      const biggest = BigInt(10) ** BigInt(18);
      film.add(
        "n can be as big as 10**18, a 1 with eighteen zeros after it. The answer can then be as big as a billion.",
        text("n", commas(biggest)),
        text("answer", commas(bigIsqrt(biggest)), "good"),
      );
      const tricky = biggest - BigInt(1);
      const exact = bigIsqrt(tricky);
      const rounded = Math.floor(Math.sqrt(Number(tricky)));
      film.add(
        `Answers must be exact. For n = 10**18 - 1, a float square root says ${commas(rounded)}. But that squared is more than n, so the right answer is ${commas(exact)}.`,
        text("n", commas(tricky)),
        text("float square root says", commas(rounded), "hot"),
        text("answer", commas(exact), "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const n = 22;
      const cand = span(0, n);
      const label = "candidates";
      film.add(
        `The answer is one of the numbers 0 to ${n}. Squares only grow, so the numbers that fit all come before the ones that do not. lo and hi mark the numbers still in play.`,
        cells(cand, { label, pointers: { lo: 0, hi: n } }),
        text("n", n),
        text("best so far", "none yet"),
      );
      let lo = 0;
      let hi = n;
      let best = -1;
      const bestText = () => (best < 0 ? "none yet" : best);
      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        const sq = mid * mid;
        film.add(
          `Try the middle number, ${mid}. ${mid} times ${mid} is ${sq}. Compare that with n, which is ${n}.`,
          cells(cand, { label, pointers: { lo, mid, hi }, tones: { ...dimOutside(cand.length, lo, hi), ...(best >= 0 ? { [best]: "cool" as const } : {}), [mid]: "lit" } }),
          text("n", n),
          text("mid times mid", sq, "lit"),
          text("best so far", bestText()),
        );
        if (sq <= n) {
          best = mid;
          lo = mid + 1;
          film.add(
            `${sq} is at most ${n}, so ${mid} fits. Record it as the best so far, then look for a bigger one: lo moves to ${lo}.`,
            cells(cand, { label, pointers: { lo, hi }, tones: { ...dimOutside(cand.length, lo, hi), [best]: "good" } }),
            text("n", n),
            text("mid times mid", sq, "good"),
            text("best so far", bestText(), "good"),
          );
        } else {
          hi = mid - 1;
          film.add(
            `${sq} is more than ${n}, so ${mid} is too big, and so is every number above it. hi moves to ${hi}.`,
            cells(cand, { label, pointers: { lo, hi }, tones: { ...dimOutside(cand.length, lo, hi), ...(best >= 0 ? { [best]: "cool" as const } : {}) } }),
            text("n", n),
            text("mid times mid", sq, "hot"),
            text("best so far", bestText()),
          );
        }
      }
      film.add(
        `lo has passed hi, so nothing is left to try. The best number that fit is ${best}: ${best} times ${best} is ${best * best}, and ${best + 1} times ${best + 1} is already ${(best + 1) ** 2}.`,
        cells(cand, { label, pointers: { lo, hi }, tones: { ...tone(cand, "dim"), [best]: "good" } }),
        text("n", n),
        text("answer", best, "good"),
      );
      const tries = Math.ceil(Math.log2(1e18 + 1));
      film.add(
        `The same steps work for n = 10**18. The range starts at a billion billion numbers, and halving gets through it in about ${tries} tries.`,
        text("n", "1,000,000,000,000,000,000"),
        text("tries needed", `about ${tries}`, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "first-and-last-position",
    tier: 3,
    table: "search",
    prep: ["lists", "loops", "big-o"],
    title: "First and Last Position",
    blurb: "Find where a repeated value starts and ends in a sorted list.",
    fn: "search_range",
    starter: `def search_range(nums, target):
    # Return [first position, last position] of target, or [-1, -1].
    pass
`,
    statement: `\`nums\` is a list of whole numbers sorted from smallest to largest. Values can repeat, so \`target\` may appear several times in a row.

Return a list of two positions: where \`target\` first appears and where it last appears.

- Positions count from zero.
- If \`target\` appears only once, both positions are the same, like \`[4, 4]\`.
- If \`target\` is not in the list at all, return \`[-1, -1]\`. That includes the empty list.`,
    examples: [
      { call: "search_range([2, 4, 4, 4, 7, 9], 4)", result: "[1, 3]" },
      { call: "search_range([2, 4, 4, 4, 7, 9], 7)", result: "[4, 4]", why: "7 appears once, so it starts and ends at the same place." },
      { call: "search_range([2, 4, 4, 4, 7, 9], 5)", result: "[-1, -1]" },
    ],
    constraints: [
      "0 <= len(nums) <= 300,000",
      "nums is sorted in increasing order. Repeats are allowed.",
      "-1,000,000,000 <= nums[i] <= 1,000,000,000, and the same for target",
      "Aim for O(log n) time, even when the target fills most of the list.",
    ],
    tests: [
      { args: [[2, 4, 4, 4, 7, 9], 4], expected: [1, 3], label: "a run of repeats in the middle" },
      { args: [[2, 4, 4, 4, 7, 9], 7], expected: [4, 4], label: "the target appears once" },
      { args: [[2, 4, 4, 4, 7, 9], 5], expected: [-1, -1], label: "the target is missing" },
      { args: [[], 3], expected: [-1, -1], label: "the empty list", hidden: true },
      { args: [[6], 6], expected: [0, 0], label: "one item that matches", hidden: true },
      { args: [[5, 5, 5, 5, 5], 5], expected: [0, 4], label: "every item is the target", hidden: true },
      { args: [[-6, -6, -2, 0, 0, 0, 3], -6], expected: [0, 1], label: "negative numbers, a run at the start", hidden: true },
      { args: [[1, 2, 8, 8, 8], 8], expected: [2, 4], label: "a run at the very end", hidden: true },
      { args: [[3, 3, 3], 9], expected: [-1, -1], label: "bigger than everything", hidden: true },
      {
        argsPy: "([0] * 100000 + [1] * 150000 + [2] * 50000, 1)",
        expected: [100000, 249999],
        label: "300,000 items, a run of 150,000",
        hidden: true,
      },
    ],
    parSeconds: 540,
    pattern: "binarysearch",
    hints: {
      nudge: "Finding one copy of the target is quick, but walking outward from it can mean walking past thousands of copies. What if a search did not stop at the first match it saw?",
      blueprint: [
        "Write one search that finds the first position and run it a second time for the last. The two runs differ in a single line.",
        "Keep lo and hi around the part of the list still in play, and a variable for the best match found so far, starting at -1.",
        "Look at the middle item. If it is smaller than the target, move lo past it. If it is bigger, move hi before it.",
        "If it equals the target, record its position, but do not stop. For the first position keep looking left: move hi to one before the middle. For the last position keep looking right: move lo to one past the middle.",
        "When lo passes hi, the recorded position is the answer for that side, or -1 if the target never showed up. Return the two answers as a list.",
      ],
    },
    debrief: {
      summary:
        "A match in the middle of a run of copies says nothing about where the run ends, so each search records the match and keeps halving toward the edge it wants. Every look still throws away half of what is left, so both edges cost O(log n) however long the run is. Finding one copy and then stepping outward is O(n) when most of the list is the target.",
      time: "O(log n)",
      space: "O(1)",
      interviewTip:
        "Say you will write one helper with a flag for left or right instead of two near copies. Then name the trap: a match is not the end of the search. Trace a list where every item is the target; the answer should be 0 and len(nums) - 1.",
    },
    demo: () => {
      const film = new Film();
      const nums = [2, 4, 4, 4, 7, 9];
      const row = (opts: { tones?: Record<number, Tone>; pointers?: Record<string, number> } = {}) => cells(nums, { label: "nums", index: true, ...opts });
      film.add("A sorted list where values can repeat, and a target. You report where the target's copies start and end.", row(), text("target", 4));
      const first = nums.indexOf(4);
      const last = nums.lastIndexOf(4);
      film.add(
        `4 appears ${last - first + 1} times in a row. The first copy is at position ${first} and the last at position ${last}. Return [${first}, ${last}].`,
        row({ tones: tone(span(first, last), "good"), pointers: { first, last } }),
        text("target", 4),
        text("answer", `[${first}, ${last}]`, "good"),
      );
      const once = nums.indexOf(7);
      film.add(
        `7 appears once. That one copy is both the first and the last, so return [${once}, ${nums.lastIndexOf(7)}].`,
        row({ tones: { [once]: "good" }, pointers: { first: once, last: once } }),
        text("target", 7),
        text("answer", `[${once}, ${nums.lastIndexOf(7)}]`, "good"),
      );
      const gap = insertSpot(nums, 5);
      film.add(
        `5 is not in the list. It would sit between ${nums[gap - 1]} and ${nums[gap]}. When there is no copy at all, return [-1, -1].`,
        row({ tones: { [gap - 1]: "cool", [gap]: "cool" } }),
        text("target", 5),
        text("answer", "[-1, -1]", "hot"),
      );
      const same = [5, 5, 5, 5, 5];
      film.add(
        `When every item is the target, the run covers the whole list: [0, ${same.length - 1}].`,
        cells(same, { label: "nums", index: true, tones: tone(span(0, same.length - 1), "good"), pointers: { first: 0, last: same.length - 1 } }),
        text("target", 5),
        text("answer", `[0, ${same.length - 1}]`, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [1, 3, 3, 5, 5, 5, 5, 5, 8, 9, 11];
      const n = nums.length;
      const target = 5;
      /** One edge search. Each look is drawn in one frame; the caption says what moved. */
      const edge = (leftmost: boolean) => {
        const name = leftmost ? "first" : "last";
        let lo = 0;
        let hi = n - 1;
        let found = -1;
        while (lo <= hi) {
          const mid = Math.floor((lo + hi) / 2);
          const v = nums[mid];
          let note: string;
          if (v < target) {
            note = `Position ${mid} holds ${v}, smaller than ${target}. The ${name} ${target} must be to the right. lo moves to ${mid + 1}.`;
          } else if (v > target) {
            note = `Position ${mid} holds ${v}, bigger than ${target}. The ${name} ${target} must be to the left. hi moves to ${mid - 1}.`;
          } else {
            note = leftmost
              ? `Position ${mid} holds a ${target}. Record it, but do not stop: an earlier ${target} could be to its left. hi moves to ${mid - 1}.`
              : `Position ${mid} holds a ${target}. Record it and keep going: a later ${target} could be to its right. lo moves to ${mid + 1}.`;
          }
          const hit = v === target;
          film.add(
            note,
            cells(nums, {
              label: "nums",
              index: true,
              pointers: { lo, mid, hi },
              tones: { ...dimOutside(n, lo, hi), ...(found >= 0 ? { [found]: "cool" as const } : {}), [mid]: hit ? "good" : "lit" },
            }),
            text("target", target),
            text(`${name} ${target} so far`, hit ? mid : found, hit ? "good" : undefined),
          );
          if (hit) found = mid;
          if (v < target || (hit && !leftmost)) lo = mid + 1;
          else hi = mid - 1;
        }
        return found;
      };
      film.add(
        `Finding one ${target} is not enough: copies can run on to both sides. Do two searches. The first hunts for the leftmost ${target}.`,
        cells(nums, { label: "nums", index: true, pointers: { lo: 0, hi: n - 1 } }),
        text("target", target),
        text(`first ${target} so far`, -1),
      );
      const first = edge(true);
      film.add(
        `lo has passed hi. Nothing to the left of position ${first} can be a ${target}, so the first ${target} is at position ${first}.`,
        cells(nums, { label: "nums", index: true, pointers: { first }, tones: { ...tone(span(0, first - 1), "dim"), [first]: "good" } }),
        text("target", target),
        text(`first ${target}`, first, "good"),
      );
      film.add(
        `Now the second search, for the rightmost ${target}. It is the same search, except that on a match it keeps looking to the right.`,
        cells(nums, { label: "nums", index: true, pointers: { lo: 0, hi: n - 1 }, tones: { [first]: "good" } }),
        text("target", target),
        text(`last ${target} so far`, -1),
      );
      const last = edge(false);
      film.add(
        `The last ${target} is at position ${last}. Return [${first}, ${last}]. Each search took a handful of looks, and that stays true however long the run of ${target}s is.`,
        cells(nums, { label: "nums", index: true, pointers: { first, last }, tones: { ...tone(span(0, n - 1), "dim"), ...tone(span(first, last), "good") } }),
        text("target", target),
        text("answer", `[${first}, ${last}]`, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "rotated-search",
    tier: 3,
    table: "search",
    prep: ["lists", "conditionals", "big-o"],
    title: "Search a Turned List",
    blurb: "Find a number in a sorted list that has been turned partway round.",
    fn: "search_rotated",
    starter: `def search_rotated(nums, target):
    # Return the position of target in nums, or -1 if it is not there.
    pass
`,
    statement: `\`nums\` started out as a list of different whole numbers sorted from smallest to largest. Then it was **rotated**: some items were taken off the front and put on the back, keeping their order. For example, \`[3, 7, 10, 15, 18, 22]\` with its first three items moved becomes \`[15, 18, 22, 3, 7, 10]\`.

Return the position of \`target\` in the rotated list, or \`-1\` if it is not there.

- Positions count from zero, in the list as you receive it.
- Any number of items may have been moved, from zero up to one less than the length. With zero moved, the list is still in plain sorted order.
- You are not told how many items were moved.
- An empty list contains nothing, so the answer for it is \`-1\`.`,
    examples: [
      { call: "search_rotated([15, 18, 22, 3, 7, 10], 7)", result: "4" },
      { call: "search_rotated([15, 18, 22, 3, 7, 10], 18)", result: "1" },
      { call: "search_rotated([15, 18, 22, 3, 7, 10], 12)", result: "-1", why: "12 would belong between 10 and 15, but it is not in the list." },
    ],
    constraints: [
      "0 <= len(nums) <= 300,000",
      "The values are all different.",
      "-1,000,000,000 <= nums[i] <= 1,000,000,000, and the same for target",
      "Aim for O(log n) time.",
    ],
    tests: [
      { args: [[15, 18, 22, 3, 7, 10], 7], expected: 4, label: "the target sits after the turn" },
      { args: [[15, 18, 22, 3, 7, 10], 18], expected: 1, label: "the target sits before the turn" },
      { args: [[15, 18, 22, 3, 7, 10], 12], expected: -1, label: "the target is missing" },
      { args: [[2, 5, 9, 11, 16], 11], expected: 3, label: "nothing moved: still fully sorted", hidden: true },
      { args: [[5, 9, 11, 16, 2], 2], expected: 4, label: "one item moved: the smallest is last", hidden: true },
      { args: [[], 4], expected: -1, label: "the empty list", hidden: true },
      { args: [[8], 8], expected: 0, label: "a single item", hidden: true },
      { args: [[4, 1], 1], expected: 1, label: "two items, turned", hidden: true },
      { args: [[0, 6, -20, -11, -8, -3], -3], expected: 5, label: "negative numbers", hidden: true },
      {
        // 0 to 299,999 with the first 100,000 moved to the back. 42 is now at 200,000 + 42.
        argsPy: "(list(range(100000, 300000)) + list(range(100000)), 42)",
        expectedPy: "200000 + 42",
        label: "300,000 items",
        hidden: true,
      },
    ],
    parSeconds: 660,
    pattern: "binarysearch",
    hints: {
      nudge: "Cut a rotated list anywhere and at least one of the two pieces is in plain sorted order. For a sorted piece you can tell from its two end values whether the target could be inside it.",
      blueprint: [
        "Keep lo and hi around the part still in play and look at the middle item. If it is the target, return its position.",
        "Compare the item at lo with the middle item. If the item at lo is not bigger, the stretch from lo to mid is in sorted order. Otherwise the stretch from mid to hi is.",
        "If the target lies between the two end values of the sorted stretch, it can only be in that stretch, so move into it. Otherwise it can only be in the other half, so move there.",
        "Moving works as in a plain search: hi goes to one before mid, or lo goes to one past mid.",
        "Use 'not bigger' (at most) in that first comparison. With two items left, lo and mid are the same position, and a stretch of one item still counts as sorted.",
        "When lo passes hi, the target is not there. Return -1.",
      ],
    },
    debrief: {
      summary:
        "The rotation breaks sorted order in only one place, so any cut through the range leaves at least one side sorted, and a sorted side can be tested for the target with its two end values. Each look either finds the target or rules out half the range, exactly like a plain search, so it stays O(log n). Finding the turning point first and then searching the right side also works, at the same cost.",
      time: "O(log n)",
      space: "O(1)",
      interviewTip:
        "Draw the list as two rising slopes with a drop between them, and explain your two cases from the picture. Then test the corners an interviewer will try: nothing moved, one item, and two items. The two-item case is where a strict less-than in the 'is the left side sorted' check breaks.",
    },
    demo: () => {
      const film = new Film();
      const sorted = [3, 7, 10, 15, 18, 22];
      const moved = 3;
      const nums = [...sorted.slice(moved), ...sorted.slice(0, moved)];
      film.add("It starts as a sorted list of different numbers.", cells(sorted, { label: "before", index: true }));
      film.add(
        `Then some items are taken off the front and put on the back, in the same order. Here the first ${moved} were moved.`,
        cells(sorted, { label: "before", index: true, tones: tone(span(0, moved - 1), "lit") }),
        cells(nums, { label: "nums, as you receive it", index: true, tones: tone(span(nums.length - moved, nums.length - 1), "lit") }),
      );
      for (const [k, target] of [7, 18].entries()) {
        const at = nums.indexOf(target);
        film.add(
          k === 0
            ? `You only see the turned list, and you are not told how many items moved. ${target} is at position ${at} in it, so the answer is ${at}.`
            : `${target} sits at position ${at} of the turned list, so the answer is ${at}. Positions always count in the list as you receive it.`,
          cells(nums, { label: "nums", index: true, tones: { [at]: "good" } }),
          text("target", target),
          text("answer", at, "good"),
        );
      }
      film.add(
        `12 is not in the list, so the answer is ${nums.indexOf(12)}.`,
        cells(nums, { label: "nums", index: true, tones: tone(span(0, nums.length - 1), "dim") }),
        text("target", 12),
        text("answer", nums.indexOf(12), "hot"),
      );
      const plain = [2, 5, 9, 11, 16];
      film.add(
        "The number of items moved can be zero, so the list may still be in plain sorted order. It can also be one, which leaves the smallest item at the very end.",
        cells(plain, { label: "nothing moved", index: true }),
        cells([...plain.slice(1), plain[0]], { label: "one item moved", index: true, tones: { [plain.length - 1]: "lit" } }),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [22, 27, 31, 3, 7, 10, 12, 15, 18];
      const n = nums.length;
      const walk = (target: number) => {
        const { looks, found } = rotatedSearch(nums, target);
        for (const look of looks) {
          const { lo, hi, mid, sortedLo, sortedHi, inside } = look;
          const base = { ...dimOutside(n, lo, hi) };
          if (mid === found) {
            film.add(
              `The middle of the range, position ${mid}, holds ${nums[mid]}. That is the target. Return ${mid}.`,
              cells(nums, { label: "nums", index: true, pointers: { lo, mid, hi }, tones: { ...dimOutside(n, mid, mid), [mid]: "good" } }),
              text("target", target),
              text("answer", mid, "good"),
            );
            break;
          }
          const leftSorted = sortedLo === lo;
          const a = nums[sortedLo];
          const b = nums[sortedHi];
          film.add(
            leftSorted
              ? `The middle holds ${nums[mid]}. The first item of the range, ${nums[lo]}, is not bigger, so positions ${lo} to ${mid} rise in plain sorted order from ${a} to ${b}.`
              : `The middle holds ${nums[mid]}. The first item of the range, ${nums[lo]}, is bigger, so the drop is on the left. Positions ${mid} to ${hi} rise in sorted order from ${a} to ${b}.`,
            cells(nums, { label: "nums", index: true, pointers: { lo, mid, hi }, tones: { ...base, ...tone(span(sortedLo, sortedHi), "cool"), [mid]: "lit" } }),
            text("target", target),
          );
          const nextLo = inside === leftSorted ? lo : mid + 1;
          const nextHi = inside === leftSorted ? mid - 1 : hi;
          const move = nextLo !== lo ? `lo moves to ${nextLo}` : `hi moves to ${nextHi}`;
          film.add(
            inside
              ? `${target} lies between ${a} and ${b}, so if it is anywhere, it is in that sorted stretch. Keep that side: ${move}.`
              : `${target} is not between ${a} and ${b}, so it cannot be in that sorted stretch. Drop it and keep the other side: ${move}.`,
            cells(nums, { label: "nums", index: true, pointers: { lo: nextLo, hi: nextHi }, tones: dimOutside(n, nextLo, nextHi) }),
            text("target", target),
          );
        }
      };
      film.add(
        "Cut a turned list at any middle point and at least one of the two halves is in plain sorted order. A sorted half can be checked for the target from its two end values.",
        cells(nums, { label: "nums", index: true, pointers: { lo: 0, hi: n - 1 } }),
        text("target", 15),
      );
      walk(15);
      film.add(
        "Search again, this time for 27. The same two questions each time: which half is sorted, and is the target inside its range?",
        cells(nums, { label: "nums", index: true, pointers: { lo: 0, hi: n - 1 } }),
        text("target", 27),
      );
      walk(27);
      film.add(
        "If the target is missing, the halves keep being dropped until lo passes hi. Then return -1, as in a plain search.",
        cells(nums, { label: "nums", index: true, tones: tone(span(0, n - 1), "dim") }),
        text("target", 20),
        text("answer", rotatedSearch(nums, 20).found, "hot"),
      );
      return film.frames;
    },
  },

  {
    id: "smallest-capacity",
    tier: 4,
    table: "search",
    prep: ["lists", "loops", "big-o"],
    title: "Smallest Load Limit",
    blurb: "Pick the lowest load limit that moves every crate in time.",
    fn: "min_capacity",
    starter: `def min_capacity(weights, days):
    # Return the smallest load limit that moves every crate in at most days trips.
    pass
`,
    statement: `A museum is moving its storage crates across town in a rented van that makes one trip a day. \`weights\` lists the crates' weights in the order they are lined up at the door, and \`days\` is how many days the move may take.

Each day the van takes the next few crates in line:

- It never skips a crate or changes the order, and a crate cannot be split.
- The total weight on one trip must be at most the van's **load limit**, its capacity, which is the same every day.

Return the smallest whole-number load limit that gets every crate moved within \`days\` days. Finishing early is fine.

The tests include long lines of heavy crates, where the answer runs into the hundreds of millions. Trying every possible limit one at a time runs out of time.`,
    examples: [
      {
        call: "min_capacity([4, 8, 2, 6, 5, 3, 7], 3)",
        result: "13",
        why: "Trips of 4 + 8, then 2 + 6 + 5, then 3 + 7. With a limit of 12 the crates need four trips.",
      },
      { call: "min_capacity([4, 8, 2, 6, 5, 3, 7], 7)", result: "8", why: "One crate a day. The limit still has to fit the heaviest crate." },
      { call: "min_capacity([4, 8, 2, 6, 5, 3, 7], 1)", result: "35", why: "Everything goes in one trip." },
    ],
    constraints: ["1 <= len(weights) <= 60,000", "1 <= weights[i] <= 1,000,000", "1 <= days <= 100,000. days may be more than the number of crates."],
    tests: [
      { args: [[4, 8, 2, 6, 5, 3, 7], 3], expected: 13, label: "three days" },
      { args: [[4, 8, 2, 6, 5, 3, 7], 7], expected: 8, label: "one crate a day" },
      { args: [[4, 8, 2, 6, 5, 3, 7], 1], expected: 35, label: "everything in one trip" },
      { args: [[9], 1], expected: 9, label: "a single crate", hidden: true },
      { args: [[3, 3, 3, 3, 3], 2], expected: 9, label: "every crate weighs the same", hidden: true },
      { args: [[1, 2, 40, 1, 2], 3], expected: 40, label: "one crate outweighs all the rest", hidden: true },
      { args: [[5, 1, 4], 10], expected: 5, label: "more days than crates", hidden: true },
      {
        // An odd number of equal crates over two days: the answer is 25,001 crates' worth,
        // a few thousand above half the total, and hundreds of millions above the heaviest crate.
        argsPy: "([9973] * 50001, 2)",
        expected: 249334973,
        label: "50,001 equal crates over 2 days",
        hidden: true,
      },
      {
        argsPy: "([i * 7919 % 999983 + 1 for i in range(60000)], 37)",
        expected: 810900306,
        label: "60,000 heavy crates over 37 days",
        hidden: true,
      },
    ],
    parSeconds: 900,
    pattern: "binarysearch",
    hints: {
      nudge: "Set the real question aside and ask a smaller one: for one particular load limit, can the move finish in time? That takes a single pass. Then ask what a yes for one limit tells you about bigger limits.",
      blueprint: [
        "Write a helper that takes a load limit and counts the trips needed: walk the crates in order, adding each to today's load, and start a new trip whenever the next crate would push the load over the limit.",
        "The answer is at least the heaviest crate, since that crate has to fit on some trip, and at most the total weight, which moves everything in one trip.",
        "If a limit finishes in time, every bigger limit does too. So between those two bounds, the limits that fail all come first and the ones that work all come after.",
        "Search that range. Try the middle limit. If it finishes within days, it might be the answer, so keep it and look lower: hi becomes mid. If not, the answer is higher: lo becomes mid + 1.",
        "When lo and hi meet, that limit is the smallest one that works. Return it.",
      ],
    },
    debrief: {
      summary:
        "Finding the smallest limit directly is hard, but checking one limit is a single greedy pass, and the check's answer flips only once as the limit grows. That turns the problem into a search over limits instead of over a list: about log2 of the total weight checks, each one pass over the crates. Packing each trip as full as it can go is safe, because leaving room on an early trip never helps a later one.",
      time: "O(n log S), S = total weight",
      space: "O(1)",
      interviewTip:
        "This shape is often called searching on the answer, and naming it helps. Explain the two bounds, then why the yes or no check flips only once, since that is what makes halving valid. The same idea solves many cousins: the slowest speed that finishes on time, the largest gap you can guarantee, the fewest days needed.",
    },
    demo: () => {
      const film = new Film();
      const weights = [4, 8, 2, 6, 5, 3, 7];
      const days = 3;
      const line = () => cells(weights, { label: "crate weights, in line order", index: true });
      film.add(
        `Crates wait in line, each with its weight. The van makes one trip a day, takes them strictly in this order, and must finish within ${days} days.`,
        line(),
        text("days allowed", days),
      );
      const tryLimit = (limit: number) => {
        const trips = packTrips(weights, limit);
        const ok = trips.length <= days;
        return { trips, ok, loads: trips.map(sum) };
      };
      const tooSmall = tryLimit(12);
      film.add(
        `Try a limit of 12. Day 2 can take 2 and 6, but adding 5 would make 13. The crates need ${tooSmall.trips.length} trips, more than ${days}. So 12 is too small.`,
        grid(tripRows(tooSmall.trips), { label: "crates on each trip", rowLabels: tooSmall.trips.map((_, i) => `day ${i + 1}`), tones: tripTones(tooSmall.trips, "hot") }),
        cells(tooSmall.loads, { label: "load on each trip" }),
        text("limit", 12),
        text("trips needed", tooSmall.trips.length, "hot"),
      );
      const enough = tryLimit(13);
      film.add(
        `With a limit of 13: 4 and 8, then 2, 6 and 5, then 3 and 7. ${enough.trips.length} trips, so the move fits in ${days} days. 13 is the smallest limit that works.`,
        grid(tripRows(enough.trips), { label: "crates on each trip", rowLabels: enough.trips.map((_, i) => `day ${i + 1}`), tones: tripTones(enough.trips, "good") }),
        cells(enough.loads, { label: "load on each trip", tones: tone(span(0, enough.loads.length - 1), "good") }),
        text("limit", 13),
        text("answer", 13, "good"),
      );
      const heaviest = Math.max(...weights);
      film.add(
        `The limit can never be lower than the heaviest crate, ${heaviest}, since that crate must go on some trip. With ${weights.length} days, one crate a day, ${heaviest} is the answer.`,
        cells(weights, { label: "crate weights, in line order", index: true, tones: { [weights.indexOf(heaviest)]: "lit" } }),
        text("days allowed", weights.length),
        text("answer", heaviest, "good"),
      );
      film.add(
        `With only 1 day, everything goes at once, so the limit has to be the total weight, ${sum(weights)}.`,
        cells(weights, { label: "crate weights, in line order", index: true, tones: tone(span(0, weights.length - 1), "good") }),
        text("days allowed", 1),
        text("answer", sum(weights), "good"),
      );
      film.add(
        "Finishing early is fine. The question is always the smallest limit that gets every crate moved within the days allowed.",
        line(),
        text("days allowed", days),
        text("answer", 13, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const weights = [3, 5, 2, 6, 4];
      const days = 3;
      const low = Math.max(...weights);
      const high = sum(weights);
      const cand = span(low, high);
      const at = (limit: number) => limit - low; // position of a limit in the candidate row
      const candLabel = "candidate limits";
      film.add(
        `The answer is a load limit. It is at least the heaviest crate, ${low}, and at most the total weight, ${high}. That gives ${cand.length} candidates. lo and hi mark the ones still in play.`,
        cells(cand, { label: candLabel, pointers: { lo: 0, hi: cand.length - 1 } }),
        cells(weights, { label: "crates, in line order" }),
        text("days allowed", days),
      );
      film.add(
        "Key fact: if a limit finishes in time, every bigger limit does too. So the limits that fail all come before the ones that work, and the job is to find where the working ones start.",
        cells(cand, { label: candLabel, pointers: { lo: 0, hi: cand.length - 1 } }),
        cells(weights, { label: "crates, in line order" }),
        text("days allowed", days),
      );
      let lo = low;
      let hi = high;
      let checks = 0;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        const trips = packTrips(weights, mid);
        const loads = trips.map(sum);
        const ok = trips.length <= days;
        checks++;
        film.add(
          ok
            ? `Try the middle limit, ${mid}. Packing each trip as full as the limit allows takes ${trips.length} trips, within ${days} days. ${mid} works, so the answer is ${mid} or lower: hi moves to ${mid}.`
            : `Try the middle limit, ${mid}. Packing each trip as full as the limit allows takes ${trips.length} trips, more than ${days}. ${mid} fails, and so does every smaller limit: lo moves to ${mid + 1}.`,
          cells(cand, {
            label: candLabel,
            pointers: { lo: at(lo), mid: at(mid), hi: at(hi) },
            tones: { ...dimOutside(cand.length, at(lo), at(hi)), [at(mid)]: ok ? "good" : "hot" },
          }),
          cells(loads, { label: `load on each trip, limit ${mid}`, tones: tone(span(0, loads.length - 1), ok ? "good" : "hot") }),
          text("trips needed", `${trips.length}, with ${days} allowed`, ok ? "good" : "hot"),
        );
        if (ok) hi = mid;
        else lo = mid + 1;
      }
      film.add(
        `lo and hi meet at ${lo}. Every limit below it has been ruled out and ${lo} itself works, so ${lo} is the smallest limit that works. That took ${checks} checks.`,
        cells(cand, { label: candLabel, pointers: { lo: at(lo), hi: at(hi) }, tones: { ...dimOutside(cand.length, at(lo), at(hi)), [at(lo)]: "good" } }),
        cells(packTrips(weights, lo).map(sum), { label: `load on each trip, limit ${lo}`, tones: tone(span(0, packTrips(weights, lo).length - 1), "good") }),
        text("answer", lo, "good"),
      );
      film.add(
        `For comparison, here is every candidate checked one by one: all the fails, then all the works. Halving found the edge in ${checks} checks instead of up to ${cand.length}.`,
        cells(cand, { label: candLabel, tones: Object.fromEntries(cand.map((c, k) => [k, packTrips(weights, c).length <= days ? "good" : "hot"])) as Record<number, Tone> }),
        text("answer", lo, "good"),
      );
      const bigTotal = 3e10;
      film.add(
        `In the big tests the total weight runs to about 30 billion. Trying every limit is hopeless, but halving that range needs only about ${Math.ceil(Math.log2(bigTotal))} checks, each one pass over the crates.`,
        text("candidates", "about 30,000,000,000"),
        text("checks needed", `about ${Math.ceil(Math.log2(bigTotal))}`, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "median-two-sorted",
    tier: 5,
    table: "search",
    prep: ["lists", "conditionals", "arithmetic", "big-o"],
    title: "Median of Two Sorted Lists",
    blurb: "Find the middle value of two sorted lists taken together.",
    fn: "find_median",
    comparator: "float",
    starter: `def find_median(a, b):
    # Return the median of all the values in a and b together, as a float.
    pass
`,
    statement: `\`a\` and \`b\` are lists of whole numbers, each sorted from smallest to largest. Values can repeat, within a list and across the two. One of the lists may be empty, but never both.

Return the **median** of all the values in both lists together, as a float.

- Picture every value from both lists in one sorted line.
- If the line has an odd number of values, the median is the one in the middle.
- If it has an even number, the median is the average of the two middle values.

For example, \`[1, 4, 9]\` and \`[2, 7]\` together make \`1, 2, 4, 7, 9\`. The middle value is \`4\`, so return \`4.0\`. Answers within 0.000001 of the true median are accepted.`,
    examples: [
      { call: "find_median([1, 4, 9], [2, 7])", result: "4.0", why: "Together: 1, 2, 4, 7, 9. Five values, so the middle one." },
      { call: "find_median([3, 8], [5, 10])", result: "6.5", why: "Together: 3, 5, 8, 10. The two middle values are 5 and 8." },
      { call: "find_median([], [6])", result: "6.0" },
    ],
    constraints: [
      "0 <= len(a) <= 200,000 and 0 <= len(b) <= 200,000, with at least one value in all",
      "-1,000,000,000 <= every value <= 1,000,000,000",
      "Aim for O(log(min(m, n))) time, where m and n are the lengths of the two lists.",
    ],
    tests: [
      { args: [[1, 4, 9], [2, 7]], expected: 4.0, label: "an odd number of values" },
      { args: [[3, 8], [5, 10]], expected: 6.5, label: "an even number of values" },
      { args: [[], [6]], expected: 6.0, label: "the first list is empty" },
      { args: [[2, 5, 11, 20], []], expected: 8.0, label: "the second list is empty", hidden: true },
      { args: [[1, 2, 3], [10, 11, 12, 13]], expected: 10.0, label: "one list entirely below the other", hidden: true },
      { args: [[30, 40], [1, 2, 3, 4]], expected: 3.5, label: "one list entirely above the other", hidden: true },
      { args: [[4, 4, 4], [4, 4]], expected: 4.0, label: "every value is the same", hidden: true },
      { args: [[-9, -3, 0], [-5, 12]], expected: -3.0, label: "negative numbers", hidden: true },
      { args: [[7], [3]], expected: 5.0, label: "one value in each list", hidden: true },
      {
        argsPy: "(list(range(-300000, 300000, 3)), list(range(-50000, 150000, 2)))",
        expected: 29999.0,
        label: "300,000 values in all",
        hidden: true,
      },
    ],
    parSeconds: 1440,
    pattern: "binarysearch",
    hints: {
      nudge: "You never need the merged line itself, only where it splits into a lower half and an upper half. If you knew how many of the lower half came from the first list, you would know everything. How could you test a guess for that number?",
      blueprint: [
        "Make a the shorter list. The lower half of the combined line holds (m + n + 1) // 2 values. If i of them come from a, the rest, half minus i, come from b.",
        "Search i over 0 to len(a). For a guess, only four values matter: the last value kept from each list and the first value left out of each.",
        "The guess is right when the last kept from a is at most the first left out of b, and the last kept from b is at most the first left out of a.",
        "If the last kept from a is too big, you took too many from a: search smaller i. If the last kept from b is too big, you took too few from a: search larger i.",
        "When one side of a cut is empty, use minus infinity for a missing last-kept value and infinity for a missing first-left-out value, so the checks still work.",
        "Once the guess is right: for an odd total, the median is the bigger of the two last-kept values. For an even total, average that with the smaller of the two first-left-out values.",
      ],
    },
    debrief: {
      summary:
        "The median is fixed by how the combined values split into a lower and an upper half, and that split is fixed by one number: how many of the lower half come from the shorter list. Testing a guess takes four values at the cut, and a failed test says which way to move, so the guess can be halved like any search. That gives O(log(min(m, n))) without ever building the merged line.",
      time: "O(log(min(m, n)))",
      space: "O(1)",
      interviewTip:
        "Start by offering the merge, O(m + n), so the interviewer sees a working answer. Then explain the cut: what i means, what half minus i means, and the two comparisons that make a cut right. Searching the shorter list keeps the other count in range, and the infinities handle cuts at the very ends. Those two details are where most attempts go wrong.",
    },
    demo: () => {
      const film = new Film();
      const merged = (a: number[], b: number[]) => [...a, ...b].sort((x, y) => x - y);
      const middle = (line: number[]) => (line.length % 2 ? [Math.floor(line.length / 2)] : [line.length / 2 - 1, line.length / 2]);
      const median = (line: number[]) => sum(middle(line).map((k) => line[k])) / middle(line).length;
      const a = [1, 4, 9];
      const b = [2, 7];
      film.add(
        `Two lists, each sorted from smallest to largest. Together they hold ${a.length + b.length} values.`,
        cells(a, { label: "a" }),
        cells(b, { label: "b" }),
      );
      const line = merged(a, b);
      film.add(
        `Picture all ${line.length} values in one sorted line. With an odd count, the median is the single middle value, ${median(line)}. Return it as a float: ${asFloat(median(line))}.`,
        cells(a, { label: "a" }),
        cells(b, { label: "b" }),
        cells(line, { label: "all values, in order", tones: tone(middle(line), "good") }),
        text("answer", asFloat(median(line)), "good"),
      );
      const c = [3, 8];
      const d = [5, 10];
      const even = merged(c, d);
      const [p, q] = middle(even).map((k) => even[k]);
      film.add(
        `With an even count there are two middle values. For these lists they are ${p} and ${q}, and the median is their average, ${asFloat(median(even))}.`,
        cells(c, { label: "a" }),
        cells(d, { label: "b" }),
        cells(even, { label: "all values, in order", tones: tone(middle(even), "good") }),
        text("answer", asFloat(median(even)), "good"),
      );
      const e = [2, 5, 5];
      const f = [5, 9];
      const dup = merged(e, f);
      film.add(
        `Values can repeat, even across the two lists. Each copy counts as its own value, so the line here is ${dup.join(", ")} and the median is ${asFloat(median(dup))}.`,
        cells(e, { label: "a" }),
        cells(f, { label: "b" }),
        cells(dup, { label: "all values, in order", tones: tone(middle(dup), "good") }),
        text("answer", asFloat(median(dup)), "good"),
      );
      film.add(
        "One list may be empty, but never both. Then the median comes from the other list alone.",
        cells([], { label: "a" }),
        cells([6], { label: "b", tones: { 0: "good" } }),
        text("answer", asFloat(median([6])), "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const show = (v: number) => (v === -Infinity ? "minus infinity" : v === Infinity ? "infinity" : String(v));
      const count = (k: number) => (k === 1 ? "1 value" : `${k} values`);
      type Marks = { aLeft?: Tone; aRight?: Tone; bLeft?: Tone; bRight?: Tone };
      /** Both lists, with the kept values shaded and the four values at the cut toned as asked. */
      const lists = (a: number[], b: number[], cut: Cut | null, marks: Marks = {}) => {
        const aTones: Record<number, Tone> = cut ? tone(span(0, cut.i - 1), "cool") : {};
        const bTones: Record<number, Tone> = cut ? tone(span(0, cut.j - 1), "cool") : {};
        const mark = (tones: Record<number, Tone>, at: number, len: number, t?: Tone) => {
          if (t && at >= 0 && at < len) tones[at] = t;
        };
        if (cut) {
          mark(aTones, cut.i - 1, a.length, marks.aLeft);
          mark(aTones, cut.i, a.length, marks.aRight);
          mark(bTones, cut.j - 1, b.length, marks.bLeft);
          mark(bTones, cut.j, b.length, marks.bRight);
        }
        return [cells(a, { label: "a (the shorter list)", index: true, tones: aTones }), cells(b, { label: "b", index: true, tones: bTones })];
      };
      /** Marks the values the median is made from. */
      const medianMarks = (cut: Cut, run: ReturnType<typeof cutSearch>, even: boolean): Marks => ({
        aLeft: cut.aLeft === run.lowMax ? "good" : undefined,
        bLeft: cut.bLeft === run.lowMax ? "good" : undefined,
        aRight: even && cut.aRight === run.highMin ? "good" : undefined,
        bRight: even && cut.bRight === run.highMin ? "good" : undefined,
      });

      const a = [7, 12, 15, 19, 26];
      const b = [1, 2, 4, 9, 10, 21, 30];
      const run = cutSearch(a, b);
      const total = a.length + b.length;
      const choices = span(0, a.length);
      const choiceLabel = "i: how many come from a";
      film.add(
        `${total} values in all, so the lower half holds ${run.half}. Do not merge. Ask instead: how many of those ${run.half} come from the shorter list, a? Call it i. The other ${run.half} minus i come from b.`,
        ...lists(a, b, null),
        text("lower half size", run.half),
      );
      film.add(
        `i can be anything from 0 to ${a.length}, the length of a. That is the range to search. Once i is known, the count from b follows.`,
        ...lists(a, b, null),
        cells(choices, { label: choiceLabel, pointers: { lo: 0, hi: a.length } }),
      );
      for (const cut of run.cuts) {
        const range = cells(choices, {
          label: choiceLabel,
          pointers: { lo: cut.lo, mid: cut.i, hi: cut.hi },
          tones: { ...dimOutside(choices.length, cut.lo, cut.hi), [cut.i]: "lit" },
        });
        film.add(
          cut.i === 0
            ? `Try i = 0: take nothing from a and ${count(cut.j)} from the front of b. With nothing kept from a, its last kept value counts as minus infinity, so a cannot have given too much.`
            : `Try i = ${cut.i}: the lower half takes ${count(cut.i)} from the front of a and ${cut.j} from the front of b. It is right only if every kept value is at most every value left out.`,
          ...lists(a, b, cut, { aLeft: "lit", aRight: "lit", bLeft: "lit", bRight: "lit" }),
          range,
        );
        if (cut.verdict === "too many from a") {
          film.add(
            `The last kept from a, ${show(cut.aLeft)}, is bigger than the first left out of b, ${show(cut.bRight)}. Too many came from a, so i must be smaller: hi moves to ${cut.i - 1}.`,
            ...lists(a, b, cut, { aLeft: "hot", bRight: "hot" }),
            range,
          );
        } else if (cut.verdict === "too few from a") {
          film.add(
            `The last kept from b, ${show(cut.bLeft)}, is bigger than the first left out of a, ${show(cut.aRight)}. Too few came from a, so i must be bigger: lo moves to ${cut.i + 1}.`,
            ...lists(a, b, cut, { bLeft: "hot", aRight: "hot" }),
            range,
          );
        } else {
          film.add(
            `Both checks pass: ${show(cut.aLeft)} is at most ${show(cut.bRight)}, and ${show(cut.bLeft)} is at most ${show(cut.aRight)}. Every kept value is at most every value left out, so this is the true lower half.`,
            ...lists(a, b, cut, { aLeft: "good", aRight: "good", bLeft: "good", bRight: "good" }),
            range,
          );
        }
      }
      const final = run.cuts[run.cuts.length - 1];
      const even = total % 2 === 0;
      film.add(
        even
          ? `The total is even, so average the biggest kept value, the bigger of ${show(final.aLeft)} and ${show(final.bLeft)}, with the smallest left out, the smaller of ${show(final.aRight)} and ${show(final.bRight)}: ${asFloat(run.median)}.`
          : `The total is odd, so the median is the biggest kept value, the bigger of ${show(final.aLeft)} and ${show(final.bLeft)}: ${asFloat(run.median)}.`,
        ...lists(a, b, final, medianMarks(final, run, even)),
        text("answer", asFloat(run.median), "good"),
      );

      const a2 = [3, 8];
      const b2 = [2, 6, 11];
      const run2 = cutSearch(a2, b2);
      const final2 = run2.cuts[run2.cuts.length - 1];
      const total2 = a2.length + b2.length;
      film.add(
        `With an odd total the lower half takes the extra value: ${total2} values, so it holds ${run2.half}. Here the right cut keeps ${count(final2.i)} from a and ${final2.j} from b, and the median is the biggest kept value: ${asFloat(run2.median)}.`,
        ...lists(a2, b2, final2, medianMarks(final2, run2, total2 % 2 === 0)),
        text("lower half size", run2.half),
        text("answer", asFloat(run2.median), "good"),
      );
      return film.frames;
    },
  },
];
