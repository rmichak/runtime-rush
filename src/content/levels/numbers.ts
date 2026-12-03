import type { Level } from "../types";
import { Film, cells, dict, grid, span, text, tone, tree, type Tone } from "@/lib/viz";

/** Side table: numbers, bits and grids. */

/** The binary digits of n, highest place first, padded with zeros to `width` places. */
function bitsOf(n: number, width: number): number[] {
  return span(0, width - 1).map((k) => Math.floor(n / 2 ** (width - 1 - k)) % 2);
}

/** What each binary place is worth, highest first: [8, 4, 2, 1] for four places. */
function placeValues(width: number): number[] {
  return span(0, width - 1).map((k) => 2 ** (width - 1 - k));
}

/** Positions of the 1s in a row of bits. */
function onesIn(bits: number[]): number[] {
  return bits.flatMap((bit, i) => (bit === 1 ? [i] : []));
}

/** The bits of n as text, like "1101". */
const binary = (n: number, width: number) => bitsOf(n, width).join("");

/** Grid key for the cell in row r, column c. */
const at = (r: number, c: number) => `${r},${c}`;

/** "a", "a and b", "a, b and c". */
function listing(items: (string | number)[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Tone every listed grid cell the same way. */
function toneCells(spots: [number, number][], t: Tone): Record<string, Tone> {
  const out: Record<string, Tone> = {};
  for (const [r, c] of spots) out[at(r, c)] = t;
  return out;
}

/** Numbers stacked as rows of bits, each place's value along the top. */
function bitRows(nums: number[], width: number, rowLabels: string[], tones: Record<string, Tone> = {}, label?: string) {
  return grid(
    nums.map((x) => bitsOf(x, width)),
    { label, rowLabels, colLabels: placeValues(width), tones },
  );
}

/** Tones for a three-row XOR picture: the places where the first two rows differ, and the 1s they make below. */
function xorTones(a: number, b: number, width: number): Record<string, Tone> {
  const out: Record<string, Tone> = {};
  for (const c of onesIn(bitsOf(a ^ b, width))) {
    out[at(0, c)] = "lit";
    out[at(1, c)] = "lit";
    out[at(2, c)] = "good";
  }
  return out;
}

/** The smallest factor of k above 1 (k itself when k is prime). */
function smallestFactor(k: number): number {
  for (let d = 2; d * d <= k; d++) if (k % d === 0) return d;
  return k;
}

const isPrime = (k: number) => k >= 2 && smallestFactor(k) === k;

const ORDINAL: Record<number, string> = { 2: "second", 3: "third", 5: "fifth", 7: "seventh" };

interface Edges {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface SpiralStep {
  side: "top row" | "right column" | "bottom row" | "left column";
  /** The cells read on this side, in order. */
  read: [number, number][];
  /** True when the check that a row or column is still left said no. */
  skipped: boolean;
  before: Edges;
  after: Edges;
}

/** Runs the four-edge spiral over a rows-by-cols grid and records every side, the empty and skipped ones too. */
function spiralSteps(rows: number, cols: number): SpiralStep[] {
  const e: Edges = { top: 0, bottom: rows - 1, left: 0, right: cols - 1 };
  const steps: SpiralStep[] = [];
  const push = (side: SpiralStep["side"], before: Edges, read: [number, number][], skipped = false) =>
    steps.push({ side, read, skipped, before, after: { ...e } });
  while (e.top <= e.bottom && e.left <= e.right) {
    let before = { ...e };
    let read: [number, number][] = [];
    for (let c = e.left; c <= e.right; c++) read.push([e.top, c]);
    e.top++;
    push("top row", before, read);
    before = { ...e };
    read = [];
    for (let r = e.top; r <= e.bottom; r++) read.push([r, e.right]);
    e.right--;
    push("right column", before, read);
    before = { ...e };
    read = [];
    if (e.top <= e.bottom) {
      for (let c = e.right; c >= e.left; c--) read.push([e.bottom, c]);
      e.bottom--;
      push("bottom row", before, read);
    } else {
      push("bottom row", before, [], true);
    }
    before = { ...e };
    read = [];
    if (e.left <= e.right) {
      for (let r = e.bottom; r >= e.top; r--) read.push([r, e.left]);
      e.left++;
      push("left column", before, read);
    } else {
      push("left column", before, [], true);
    }
  }
  return steps;
}

/** A square grid turned a quarter turn clockwise: row r, column c moves to row c, column n - 1 - r. */
function turned<T>(g: T[][]): T[][] {
  const n = g.length;
  return span(0, n - 1).map((r) => span(0, n - 1).map((c) => g[n - 1 - c][r]));
}

/** Capital letters laid out as an n-by-n grid: A B C / D E F / G H I. */
function letterGrid(n: number): string[][] {
  return span(0, n - 1).map((r) => span(0, n - 1).map((c) => String.fromCharCode(65 + r * n + c)));
}

/**
 * The bit paths of some numbers as a binary tree: from the top, a 0 bit goes
 * left and a 1 bit goes right. Returns the level-order list the film draws and
 * where each path prefix ("", "0", "01", ...) sits in it.
 */
function bitTree(nums: number[], width: number) {
  const prefixes = new Set<string>([""]);
  for (const x of nums) {
    const b = binary(x, width);
    for (let d = 1; d <= width; d++) prefixes.add(b.slice(0, d));
  }
  const values: (string | null)[] = ["top"];
  const index = new Map<string, number>([["", 0]]);
  const queue = [""];
  for (let head = 0; head < queue.length; head++) {
    for (const bit of ["0", "1"]) {
      const child = queue[head] + bit;
      if (prefixes.has(child)) {
        index.set(child, values.length);
        values.push(bit);
        queue.push(child);
      } else {
        values.push(null);
      }
    }
  }
  while (values.length > 0 && values[values.length - 1] === null) values.pop();
  return { values, index, prefixes };
}

/** Walks the bit tree for x, stepping the opposite way from x's bit whenever that branch exists. */
function bestPartner(x: number, nums: number[], width: number) {
  const { prefixes } = bitTree(nums, width);
  const own = binary(x, width);
  let path = "";
  const steps: { place: number; bit: string; want: string; took: string; path: string }[] = [];
  for (let d = 0; d < width; d++) {
    const bit = own[d];
    const want = bit === "0" ? "1" : "0";
    const took = prefixes.has(path + want) ? want : bit;
    path += took;
    steps.push({ place: 2 ** (width - 1 - d), bit, want, took, path });
  }
  const partner = parseInt(path, 2);
  return { steps, partner, value: x ^ partner };
}

/** Prefixes of a path, from the top of the tree down: "", "0", "01", ... */
const pathPrefixes = (path: string) => span(0, path.length).map((d) => path.slice(0, d));

export const numbers: Level[] = [
  {
    id: "count-set-bits",
    tier: 2,
    table: "numbers",
    prep: ["binary-numbers", "loops", "arithmetic"],
    title: "Count the Ones",
    blurb: "How many 1s does a number have when it is written in binary?",
    fn: "count_ones",
    starter: `def count_ones(n):
    # Return how many 1s n has when it is written in binary.
    pass
`,
    statement: `You get a whole number \`n\` that is zero or more. Write it in binary (base 2) and count how many of its binary digits are 1. Return that count.

- In binary, each place is worth double the place to its right: 1, 2, 4, 8, 16 and so on, and every digit is a 0 or a 1. 13 is 8 + 4 + 1, so it is written \`1101\` and has three 1s.
- \`0\` has no 1s, so it returns 0.
- \`n\` can be as large as \`2**60\`, a number with 61 binary digits.`,
    examples: [
      { call: "count_ones(13)", result: "3", why: "13 is 1101 in binary." },
      { call: "count_ones(16)", result: "1", why: "16 is 10000: a single 1 followed by zeros." },
      { call: "count_ones(255)", result: "8", why: "255 is 11111111." },
    ],
    constraints: ["0 <= n <= 2**60", "Return an int."],
    tests: [
      { args: [13], expected: 3, label: "a small number" },
      { args: [16], expected: 1, label: "a power of two" },
      { args: [255], expected: 8, label: "eight 1s in a row" },
      { args: [0], expected: 0, label: "zero", hidden: true },
      { args: [1], expected: 1, label: "one", hidden: true },
      { args: [1000000007], expected: 16, label: "a ten-digit number", hidden: true },
      { argsPy: "(2**60,)", expected: 1, label: "the largest input, a power of two", hidden: true },
      { argsPy: "(2**60 - 1,)", expected: 60, label: "sixty 1s in a row", hidden: true },
      { argsPy: "(int('10' * 30, 2),)", expected: 30, label: "1s and 0s taking turns, 60 digits long", hidden: true },
    ],
    parSeconds: 300,
    pattern: "bits",
    hints: {
      nudge: "Write a number and the number one less than it in binary, one above the other. Look at what happened to the lowest 1. Is there a way to remove exactly one 1 per step?",
      blueprint: [
        "Start a count at 0.",
        "While n is not 0, replace n with n & (n - 1), the AND of n and n minus 1.",
        "Subtracting 1 turns the lowest 1 into a 0 and every 0 below it into a 1. The AND keeps only the places where both numbers have a 1, so the lowest 1 disappears and nothing else changes.",
        "Add 1 to the count each time round the loop.",
        "When n reaches 0, every 1 has been removed exactly once. Return the count.",
      ],
    },
    debrief: {
      summary:
        "Subtracting 1 flips the lowest 1 and every place below it, so n & (n - 1) removes exactly one 1 from n. The loop runs once per 1, not once per binary digit. Python can also do the whole job in one line with bin(n).count('1'), or n.bit_count() from Python 3.10 on.",
      time: "O(number of 1s), at most 60 here",
      space: "O(1)",
      interviewTip:
        "Start with the plain loop: check the last bit with n & 1, then shift right with n >> 1. Then offer n & (n - 1) and say why it is better: it loops once per 1 instead of once per digit. Mention the one-liner as well, and say what you would do with a negative number, since Python integers have no fixed width and both loops would never end.",
    },
    demo: () => {
      const film = new Film();
      const n = 13;
      const width = 4;
      const bits = bitsOf(n, width);
      const places = placeValues(width);
      const ones = onesIn(bits);
      const zeros = span(0, width - 1).filter((i) => bits[i] === 0);
      const bitsLabel = `${n} in binary`;
      film.add(`You get one whole number, here ${n}. The question is about how it looks in binary, where every digit is a 0 or a 1.`, text("n", n));
      film.add(
        "In binary each place is worth double the place to its right: 1, 2, 4, 8 and so on. A number is written by putting a 1 in the places that add up to it.",
        cells(places, { label: "place value" }),
        cells(bits, { label: bitsLabel }),
      );
      film.add(
        `${n} is ${ones.map((i) => places[i]).join(" + ")}. Those places hold a 1, and the ${listing(zeros.map((i) => places[i]))} place holds a 0.`,
        cells(places, { label: "place value", tones: tone(ones, "good") }),
        cells(bits, { label: bitsLabel, tones: { ...tone(ones, "good"), ...tone(zeros, "dim") } }),
      );
      film.add(
        `Count the 1s: there are ${ones.length}. Return ${ones.length}.`,
        cells(places, { label: "place value" }),
        cells(bits, { label: bitsLabel, tones: tone(ones, "good") }),
        text("answer", ones.length, "good"),
      );
      const power = 16;
      const powerWidth = 5;
      const powerBits = bitsOf(power, powerWidth);
      film.add(
        `${power} is a power of two, so it is a single 1 followed by zeros. Return ${onesIn(powerBits).length}.`,
        cells(placeValues(powerWidth), { label: "place value" }),
        cells(powerBits, { label: `${power} in binary`, tones: tone(onesIn(powerBits), "good") }),
        text("answer", onesIn(powerBits).length, "good"),
      );
      film.add(
        "0 has no 1s at all, so it returns 0. The largest input, 2 to the power 60, has 61 binary digits, and the answer is still the count of its 1s.",
        text("n", 0),
        text("answer", 0, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const width = 6;
      const start = 44;
      const places = placeValues(width);
      const placeRow = cells(places, { label: "place value" });
      const row = (n: number, label: string, tones: Record<number, Tone> = {}) => cells(bitsOf(n, width), { label, tones });
      const lowest = (n: number) => {
        const ones = onesIn(bitsOf(n, width));
        return ones[ones.length - 1];
      };
      const low = lowest(start);
      film.add(
        `Look at what subtracting 1 does in binary. ${start} is ${binary(start, width)} and ${start - 1} is ${binary(start - 1, width)}: the lowest 1 became a 0, every 0 below it became a 1, and nothing above it changed.`,
        placeRow,
        row(start, `${start}`, tone(span(low, width - 1), "lit")),
        row(start - 1, `${start - 1}`, tone(span(low, width - 1), "lit")),
      );
      film.add(
        `The AND of two numbers keeps a 1 only in places where both have a 1. The places that changed now disagree, so ${start} AND ${start - 1} is ${start} with its lowest 1 switched off.`,
        placeRow,
        row(start, `${start}`, tone(span(low, width - 1), "lit")),
        row(start - 1, `${start - 1}`, tone(span(low, width - 1), "lit")),
        row(start & (start - 1), `${start} AND ${start - 1} = ${start & (start - 1)}`, { [low]: "hot" }),
      );
      let n = start;
      let count = 0;
      let rounds = 0;
      while (n > 0) {
        const less = n - 1;
        const next = n & less;
        const lo = lowest(n);
        count++;
        rounds++;
        film.add(
          `n is ${n}. n minus 1 is ${less}, and their AND is ${next}: the 1 in the ${places[lo]} place is gone. Add one to the count, which is now ${count}, and carry on with ${next}.`,
          placeRow,
          row(n, `n = ${n}`, { ...tone(onesIn(bitsOf(n, width)), "cool"), [lo]: "lit" }),
          row(less, `n - 1 = ${less}`, tone(span(lo, width - 1), "lit")),
          row(next, `next n = ${next}`, { ...tone(onesIn(bitsOf(next, width)), "cool"), [lo]: "hot" }),
        );
        n = next;
      }
      film.add(
        `n is now 0, so no 1s are left. Each round removed exactly one, so return ${count}.`,
        placeRow,
        row(0, "n = 0", tone(span(0, width - 1), "dim")),
        text("answer", count, "good"),
      );
      film.add(
        `Checking the last digit and shifting right takes one round per binary digit: ${width} here. This loop takes one round per 1: ${rounds} here, and never more than the digit count.`,
        text("rounds, one per digit", width),
        text("rounds, one per 1", rounds, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "single-number",
    tier: 2,
    table: "numbers",
    prep: ["binary-numbers", "lists", "dicts", "big-o"],
    title: "The Unpaired Number",
    blurb: "Every number in the list has a twin except one. Find it.",
    fn: "single_number",
    starter: `def single_number(nums):
    # Return the one value that appears only once.
    pass
`,
    statement: `You get a list of whole numbers, \`nums\`. Every value in it appears exactly **twice**, except one value that appears only **once**. Return that one value.

- The two copies of a value can sit anywhere in the list. They do not have to be next to each other.
- Values can be negative or zero.
- There is always exactly one value without a twin, so the length is odd. A list of one number returns that number.

The lists get long, up to 200,001 numbers. Counting each value by scanning the whole list again works on small inputs and runs out of time on the big ones.`,
    examples: [
      { call: "single_number([4, 9, 4])", result: "9" },
      { call: "single_number([7, 3, 5, 3, 7])", result: "5", why: "7 and 3 each appear twice. 5 appears once." },
      { call: "single_number([-2, 8, 8])", result: "-2" },
    ],
    constraints: [
      "1 <= len(nums) <= 200,001, and the length is odd",
      "-1,000,000,000 <= nums[i] <= 1,000,000,000",
      "Every value appears exactly twice, except one that appears exactly once.",
      "Goal: one pass and a fixed amount of extra memory. The tests check only the answer.",
    ],
    tests: [
      { args: [[4, 9, 4]], expected: 9, label: "three numbers" },
      { args: [[7, 3, 5, 3, 7]], expected: 5, label: "twins far apart" },
      { args: [[-2, 8, 8]], expected: -2, label: "a negative answer" },
      { args: [[42]], expected: 42, label: "a single number", hidden: true },
      { args: [[11, 6, 0, 6, 11]], expected: 0, label: "the answer is zero", hidden: true },
      { args: [[-5, 13, -5, 13, -21]], expected: -21, label: "negative twins, the answer last", hidden: true },
      { args: [[-1000000000, -1000000000, 999999999]], expected: 999999999, label: "the most extreme values", hidden: true },
      {
        // 100,000 different values, then the same values in reverse order with the
        // unpaired value slipped in at position 170,000.
        argsPy:
          "(lambda a: (a + a[::-1][:70000] + [31415926] + a[::-1][70000:],))([(i * 7919) % 1000003 * 1999 - 999000000 for i in range(1, 100001)])",
        expected: 31415926,
        label: "200,001 numbers, the answer near the end",
        hidden: true,
      },
    ],
    parSeconds: 360,
    pattern: "bits",
    hints: {
      nudge: "Think of each number as a row of binary digits. Is there a way to combine numbers so that two equal ones wipe each other out, whatever order they arrive in and whatever sits between them?",
      blueprint: [
        "XOR, written ^ in Python, compares two numbers place by place in binary: a place becomes 1 where the bits differ and 0 where they match.",
        "Three facts follow. A number XOR itself is 0. A number XOR 0 is the number. And the order of a chain of XORs does not change the result.",
        "Start a running total at 0.",
        "XOR every number in the list into the total.",
        "Each pair cancels to 0 wherever its two copies sit, so the total ends as the one value with no twin. Return it.",
      ],
    },
    debrief: {
      summary:
        "XOR has three useful properties: a number XOR itself is 0, a number XOR 0 is unchanged, and the order of a chain of XORs does not matter. So XOR-ing the whole list lets every pair cancel wherever its copies sit, and leaves only the value with no twin. A dictionary of counts is also O(n) time, but it needs memory for every distinct value, while XOR needs one variable.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "Offer the dictionary of counts first, then expect the follow-up: can you do it with no extra memory? State the three XOR facts before you write the loop, because the loop itself is two lines. A common next question is the version where every other value appears three times. XOR alone does not solve that one, so be ready to count the 1s in each binary place instead.",
    },
    demo: () => {
      const film = new Film();
      const nums = [7, 3, 5, 3, 7];
      const where = new Map<number, number[]>();
      nums.forEach((x, i) => where.set(x, [...(where.get(x) ?? []), i]));
      film.add(
        "A list of whole numbers. Every value appears exactly twice, except one value that appears only once.",
        cells(nums, { label: "nums", index: true }),
      );
      const paired: number[] = [];
      let remarked = false;
      for (const [value, spots] of where) {
        if (spots.length !== 2) continue;
        const remark: boolean = !remarked && spots[1] - spots[0] > 1;
        if (remark) remarked = true;
        film.add(
          `The two ${value}s are a pair, at positions ${spots[0]} and ${spots[1]}.${remark ? " The copies do not have to sit next to each other." : ""}`,
          cells(nums, { label: "nums", index: true, tones: { ...tone(paired, "dim"), ...tone(spots, "cool") } }),
        );
        paired.push(...spots);
      }
      const lone = [...where].find(([, spots]) => spots.length === 1)!;
      film.add(
        `${lone[0]} has no twin. It is the answer: return ${lone[0]}.`,
        cells(nums, { label: "nums", index: true, tones: { ...tone(paired, "dim"), [lone[1][0]]: "good" } }),
        text("answer", lone[0], "good"),
      );
      film.add(
        "A list can also hold one number. With nothing to pair it with, that number is the answer.",
        cells([42], { label: "nums", index: true, tones: { 0: "good" } }),
        text("answer", 42, "good"),
      );
      film.add(
        "Values can be negative or zero, and lists run to 200,001 numbers. Counting each value by scanning the whole list again is too slow at that size.",
        cells([11, 6, 0, 6, 11], { label: "nums", index: true, tones: { 0: "dim", 1: "dim", 2: "good", 3: "dim", 4: "dim" } }),
        text("answer", 0, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const width = 3;
      film.add(
        `XOR compares two numbers place by place in binary. A place gets a 1 where the two bits differ and a 0 where they match. So 6 XOR 3 is ${6 ^ 3}.`,
        bitRows([6, 3, 6 ^ 3], width, ["6", "3", `6 XOR 3 = ${6 ^ 3}`], xorTones(6, 3, width)),
      );
      film.add(
        "A number XOR itself is 0, because every place matches. Here 5 XOR 5 is 0.",
        bitRows([5, 5, 0], width, ["5", "5", "5 XOR 5 = 0"], xorTones(5, 5, width)),
      );
      film.add(
        "XOR with 0 changes nothing: every place copies the other number's bit. The order of a chain of XORs does not matter either, so twins cancel wherever they sit.",
        bitRows([0, 5, 5], width, ["0", "5", "0 XOR 5 = 5"], xorTones(0, 5, width)),
      );
      const nums = [7, 3, 5, 3, 7];
      film.add(
        "So XOR the whole list into a running total that starts at 0, and let every pair cancel out.",
        cells(nums, { label: "nums", index: true }),
        text("total", 0),
      );
      let total = 0;
      const open: number[] = [];
      nums.forEach((x, i) => {
        const before = total;
        total ^= x;
        const second = open.includes(x);
        if (second) open.splice(open.indexOf(x), 1);
        else open.push(x);
        const after =
          before === 0
            ? "XOR with 0 copies the number."
            : second
              ? `That was the second ${x}, so the two ${x}s have cancelled. ${open.length === 1 ? `Only ${open[0]} is left in the total.` : `The total now carries ${listing(open)}.`}`
              : `The total now carries ${listing(open)}.`;
        film.add(
          `Total ${before} XOR ${x} is ${total}. ${after}`,
          cells(nums, { label: "nums", index: true, pointers: { i }, tones: { ...tone(span(0, i - 1), "dim"), [i]: "lit" } }),
          bitRows([before, x, total], width, [`total ${before}`, `${x}`, `new total ${total}`], xorTones(before, x, width)),
        );
      });
      const lonePos = nums.indexOf(total);
      film.add(
        `The list is done. Every pair cancelled to 0, and the total is ${total}, the value with no twin. One pass and one variable.`,
        cells(nums, { label: "nums", index: true, tones: { ...tone(span(0, nums.length - 1), "dim"), [lonePos]: "good" } }),
        text("answer", total, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "count-primes",
    tier: 3,
    table: "numbers",
    prep: ["loops", "lists", "big-o"],
    title: "Counting Primes",
    blurb: "How many prime numbers are there below n?",
    fn: "count_primes",
    starter: `def count_primes(n):
    # Return how many prime numbers are less than n.
    pass
`,
    statement: `A **prime** is a whole number greater than 1 that can be divided evenly only by 1 and by itself. The first few are 2, 3, 5, 7, 11 and 13. Neither 0 nor 1 is prime.

You get a whole number \`n\`. Return how many primes are **strictly less than** \`n\`.

- \`n\` itself is never counted, even when it is prime.
- When \`n\` is 0, 1 or 2 there are no primes below it, so return 0.

\`n\` goes up to 1,000,000, and several tests are that large. Testing each number below \`n\` for divisors one at a time is too slow at that size.`,
    examples: [
      { call: "count_primes(10)", result: "4", why: "2, 3, 5 and 7." },
      { call: "count_primes(30)", result: "10", why: "2, 3, 5, 7, 11, 13, 17, 19, 23 and 29." },
      { call: "count_primes(2)", result: "0", why: "2 is prime, but it is not below 2." },
    ],
    constraints: ["0 <= n <= 1,000,000", "Return an int."],
    tests: [
      { args: [10], expected: 4, label: "the primes below 10" },
      { args: [30], expected: 10, label: "the primes below 30" },
      { args: [2], expected: 0, label: "2 is not below 2" },
      { args: [0], expected: 0, label: "zero", hidden: true },
      { args: [1], expected: 0, label: "one", hidden: true },
      { args: [1000000], expected: 78498, label: "one million", hidden: true },
      { args: [999983], expected: 78497, label: "n is the largest prime below a million", hidden: true },
      { args: [999984], expected: 78498, label: "n is one past that prime", hidden: true },
      { args: [888888], expected: 70478, label: "888,888", hidden: true },
      { args: [777777], expected: 62301, label: "777,777", hidden: true },
    ],
    parSeconds: 600,
    pattern: "math",
    hints: {
      nudge: "Turn the question around. Instead of asking whether each number has a divisor, ask what a prime you have found tells you about the numbers after it.",
      blueprint: [
        "Make a list of n flags, one for each number below n, all set to True, then set the flags for 0 and 1 to False. A bytearray is a compact choice. Return 0 straight away when n is 2 or less.",
        "Go through p = 2, 3, 4 and onward while p times p is less than n.",
        "If the flag for p is still True, p is prime. Set the flags of p times p, p times p plus p, and every p-th number after that to False. Smaller multiples of p also have a smaller prime factor, so they are False already.",
        "If the flag for p is already False, skip it. Its multiples went when its smallest factor's multiples did.",
        "In Python, assigning to a slice with a step marks a whole run of flags at once, far faster than an inner loop.",
        "Count the flags that are still True and return the count.",
      ],
    },
    debrief: {
      summary:
        "Every number that is not prime has a prime factor no bigger than its square root, so crossing out the multiples of each prime up to the square root of n leaves exactly the primes. A prime p costs about n / p steps, and adding n / p over all the primes gives about n log log n, which grows barely faster than n. Testing each number by division costs about n times the square root of n instead.",
      time: "O(n log log n)",
      space: "O(n)",
      interviewTip:
        "Name the sieve of Eratosthenes and explain why the marking starts at p times p. Watch the edges: n itself is never counted, and anything 2 or below returns 0. In Python, use a bytearray for the flags and slice assignment for the marking; both matter at a million.",
    },
    demo: () => {
      const film = new Film();
      const n = 20;
      const nums = span(0, n - 1);
      const label = `numbers below ${n}`;
      const primes = nums.filter(isPrime);
      film.add(
        `You get a number n, here ${n}. Look at every whole number below it, from 0 up to ${n - 1}. ${n} itself is not included.`,
        cells(nums, { label, pointers: { n: n } }),
      );
      film.add("0 and 1 are never prime. A prime has to be greater than 1.", cells(nums, { label, tones: tone([0, 1], "dim") }));
      const small = span(2, 10);
      const smallPrimes = small.filter(isPrime);
      const smallOthers = small.filter((k) => !isPrime(k));
      film.add(
        `${listing(smallPrimes)} are prime. Nothing divides them evenly except 1 and themselves.`,
        cells(nums, { label, tones: { ...tone([0, 1], "dim"), ...tone(smallPrimes, "good") } }),
      );
      const shown = smallOthers.slice(-2);
      film.add(
        `${listing(smallOthers)} are not. Each splits into smaller factors: ${shown.map((k) => `${k} is ${smallestFactor(k)} times ${k / smallestFactor(k)}`).join(", and ")}.`,
        cells(nums, { label, tones: { ...tone([0, 1], "dim"), ...tone(smallPrimes, "good"), ...tone(smallOthers, "hot") } }),
      );
      film.add(
        `Carrying on up to ${n - 1}, the primes are ${listing(primes)}. That is ${primes.length} of them, so return ${primes.length}.`,
        cells(nums, { label, tones: { ...tone(nums, "dim"), ...tone(primes, "good") } }),
        text("answer", primes.length, "good"),
      );
      const m = 13;
      const below = span(0, m - 1);
      const belowPrimes = below.filter(isPrime);
      film.add(
        `n itself never counts. For n = ${m} the primes below it are ${listing(belowPrimes)}, so return ${belowPrimes.length}, even though ${m} is prime.`,
        cells(below, { label: `numbers below ${m}`, pointers: { n: m }, tones: { ...tone(below, "dim"), ...tone(belowPrimes, "good") } }),
        text("answer", belowPrimes.length, "good"),
      );
      film.add(
        "n can be as large as 1,000,000, and several tests are that big. Checking each number for divisors one at a time takes too long there.",
        text("largest n", "1,000,000"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const n = 50;
      const cols = 10;
      const board = span(0, n / cols - 1).map((r) => span(0, cols - 1).map((c) => r * cols + c));
      const key = (k: number) => at(Math.floor(k / cols), k % cols);
      const crossed = new Set<number>([0, 1]);
      const primes: number[] = [];
      const view = (extra: Record<string, Tone> = {}) => {
        const tones: Record<string, Tone> = {};
        for (const k of crossed) tones[key(k)] = "dim";
        for (const p of primes) tones[key(p)] = "good";
        return grid(board, { label: `numbers below ${n}`, tones: { ...tones, ...extra } });
      };
      film.add(
        `Give every number below ${n} a flag that starts as "maybe prime". Cross out 0 and 1 straight away, because they are never prime.`,
        view(),
      );
      let p = 2;
      for (; p * p < n; p++) {
        if (crossed.has(p)) {
          film.add(
            `${p} is already crossed out, so skip it. Every multiple of ${p} is also a multiple of ${smallestFactor(p)}, and those are gone already.`,
            view({ [key(p)]: "lit" }),
          );
          continue;
        }
        primes.push(p);
        film.add(`${p} is not crossed out, so it is prime. That means every larger multiple of ${p} is not.`, view({ [key(p)]: "lit" }));
        const hits: number[] = [];
        for (let k = p * p; k < n; k += p) hits.push(k);
        const hitTones: Record<string, Tone> = { [key(p)]: "good" };
        for (const k of hits) hitTones[key(k)] = "hot";
        const earlier = span(2, p - 1).map((k) => k * p);
        const why =
          p === 2
            ? ""
            : earlier.length === 1
              ? ` Start at ${p * p} because the smaller multiple, ${earlier[0]}, was crossed out by a smaller prime.`
              : ` Start at ${p * p} because the smaller multiples, ${earlier.length <= 3 ? listing(earlier) : `${earlier[0]} to ${earlier[earlier.length - 1]}`}, were crossed out by smaller primes.`;
        const note =
          hits.length === 1
            ? `Cross out ${p * p}, which is ${p} times ${p}. The next multiple is past the end.${why}`
            : `Cross out every ${ORDINAL[p] ?? `${p}th`} number from ${p * p}, which is ${p} times ${p}: ${hits.length <= 5 ? listing(hits) : `${hits.slice(0, 3).join(", ")} and so on up to ${hits[hits.length - 1]}`}.${why}`;
        film.add(note, view(hitTones));
        for (const k of hits) crossed.add(k);
      }
      film.add(
        `${p} times ${p} is ${p * p}, past the end, so stop. Any number below ${n} that has a factor has one no bigger than ${p - 1}, and it has been crossed out already.`,
        view(),
      );
      const survivors = span(2, n - 1).filter((k) => !crossed.has(k));
      for (const k of survivors) if (!primes.includes(k)) primes.push(k);
      film.add(
        `Everything still standing is prime. Count them: ${survivors.length} primes below ${n}, so return ${survivors.length}.`,
        view(),
        text("answer", survivors.length, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "spiral-order",
    tier: 3,
    table: "numbers",
    prep: ["grids", "lists", "loops"],
    title: "Spiral Walk",
    blurb: "Read a grid in a clockwise spiral, from the outside in.",
    fn: "spiral_order",
    starter: `def spiral_order(matrix):
    # Return the values in clockwise spiral order, as one list.
    pass
`,
    statement: `You get a grid, \`matrix\`, as a list of rows. Every row has the same number of values. Read every value exactly once in a clockwise spiral, and return the values in the order you read them as one flat list.

The spiral starts at the top-left corner and goes:

- right along the top row,
- down the right-hand column,
- left along the bottom row,
- up the left-hand column,

and then does the same on the ring of values inside, one ring further in each time, until every value has been read.

- The grid can be wide, tall, a single row, a single column or a single value.
- Values can repeat. Each **position** is read once, whatever value it holds.`,
    examples: [
      { call: "spiral_order([[3, 1, 4], [1, 5, 9], [2, 6, 5]])", result: "[3, 1, 4, 9, 5, 6, 2, 1, 5]", why: "The outer ring clockwise from the top-left, then the 5 in the middle." },
      {
        call: "spiral_order([[10, 20, 30, 40, 50], [11, 21, 31, 41, 51], [12, 22, 32, 42, 52]])",
        result: "[10, 20, 30, 40, 50, 51, 52, 42, 32, 22, 12, 11, 21, 31, 41]",
      },
      { call: "spiral_order([[7, 8, 9]])", result: "[7, 8, 9]", why: "A single row is read left to right." },
    ],
    constraints: ["1 <= number of rows <= 150", "1 <= number of columns <= 150", "-100,000 <= matrix[r][c] <= 100,000"],
    tests: [
      { args: [[[3, 1, 4], [1, 5, 9], [2, 6, 5]]], expected: [3, 1, 4, 9, 5, 6, 2, 1, 5], label: "a 3 by 3 grid with repeated values" },
      {
        args: [[[10, 20, 30, 40, 50], [11, 21, 31, 41, 51], [12, 22, 32, 42, 52]]],
        expected: [10, 20, 30, 40, 50, 51, 52, 42, 32, 22, 12, 11, 21, 31, 41],
        label: "a wide grid",
      },
      { args: [[[7, 8, 9]]], expected: [7, 8, 9], label: "a single row" },
      { args: [[[4], [5], [6]]], expected: [4, 5, 6], label: "a single column", hidden: true },
      { args: [[[-3]]], expected: [-3], label: "a single value", hidden: true },
      { args: [[[1, 2], [3, 4], [5, 6], [7, 8], [9, 10]]], expected: [1, 2, 4, 6, 8, 10, 9, 7, 5, 3], label: "a tall, narrow grid", hidden: true },
      {
        args: [[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]],
        expected: [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7],
        label: "the inner ring is a single row",
        hidden: true,
      },
      {
        args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12], [13, 14, 15]]],
        expected: [1, 2, 3, 6, 9, 12, 15, 14, 13, 10, 7, 4, 5, 8, 11],
        label: "the inner ring is a single column",
        hidden: true,
      },
      {
        args: [[[9, 9, 9, 9], [9, 1, 2, 9], [9, 4, 3, 9], [9, 9, 9, 9]]],
        expected: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 1, 2, 3, 4],
        label: "the whole outer ring holds one value",
        hidden: true,
      },
      {
        // Each cell holds its own place in the spiral, so the answer counts up from 0.
        argsPy:
          "(lambda m, n: ([[(lambda k: m * n - (m - 2 * k) * (n - 2 * k) + (c - k if r == k else (n - 1 - 2 * k) + (r - k) if c == n - 1 - k else (n - 1 - 2 * k) + (m - 1 - 2 * k) + (n - 1 - k - c) if r == m - 1 - k else 2 * (n - 1 - 2 * k) + (m - 1 - 2 * k) + (m - 1 - k - r)))(min(r, c, m - 1 - r, n - 1 - c)) for c in range(n)] for r in range(m)],))(120, 90)",
        expectedPy: "list(range(120 * 90))",
        label: "a 120 by 90 grid",
        hidden: true,
      },
    ],
    parSeconds: 660,
    pattern: "matrix",
    hints: {
      nudge: "Keep track of the part of the grid you have not read yet. What shape is it after you finish each side, and what changes about it?",
      blueprint: [
        "Keep four edges for the unread part of the grid: the top and bottom rows and the left and right columns. Start them at the grid's own edges.",
        "Read the top row from left to right, then move the top edge down by one.",
        "Read the right column from top to bottom, then move the right edge in by one.",
        "If top is still at or above bottom, read the bottom row from right to left and move the bottom edge up. If left is still at or before right, read the left column from bottom to top and move the left edge in.",
        "Repeat while top is at or above bottom and left is at or before right. The two checks in the step before are what stop a single middle row or column from being read twice.",
      ],
    },
    debrief: {
      summary:
        "The part of the grid not yet read is always a rectangle, so four numbers describe it completely. Each side you read shrinks that rectangle by one row or one column, and every value is read exactly once. The two checks before the bottom row and the left column handle a rectangle that has shrunk to a single row or column.",
      time: "O(rows * cols)",
      space: "O(1) beyond the output list",
      interviewTip:
        "Before you say you are done, run your loop by hand on a single row, a single column and a 3 by 4 grid. Most spiral bugs read a middle row or column twice, and those three cases catch them. Another way is to walk in one direction and turn right whenever the next cell is outside the grid or already read. Mention it, but it needs a grid of marks, while the four edges need nothing extra.",
    },
    demo: () => {
      const film = new Film();
      const g = [
        [8, 3, 6, 1, 4],
        [2, 9, 5, 7, 0],
        [6, 1, 3, 8, 2],
        [5, 4, 9, 7, 3],
      ];
      const rows = g.length;
      const cols = g[0].length;
      const steps = spiralSteps(rows, cols);
      const words: Record<SpiralStep["side"], string> = {
        "top row": "Start at the top-left corner and go right along the top row.",
        "right column": "Then go down the right-hand column.",
        "bottom row": "Then go left along the bottom row.",
        "left column": "Then go up the left-hand column, stopping below the corner where the walk began.",
      };
      const walked: [number, number][] = [];
      const out: number[] = [];
      const picture = (now: [number, number][]) => [
        grid(g, { label: "matrix", tones: { ...toneCells(walked, "good"), ...toneCells(now, "lit") } }),
        cells(out, { label: "read so far", tones: { ...tone(span(0, out.length - now.length - 1), "good"), ...tone(span(out.length - now.length, out.length - 1), "lit") } }),
      ];
      film.add(
        `A grid with ${rows} rows and ${cols} columns. Read every value once, in a clockwise spiral that starts at the top-left corner and works inward.`,
        grid(g, { label: "matrix" }),
        cells([], { label: "read so far" }),
      );
      const firstLap = steps.slice(0, 4);
      for (const step of firstLap) {
        out.push(...step.read.map(([r, c]) => g[r][c]));
        film.add(words[step.side], ...picture(step.read));
        walked.push(...step.read);
      }
      const inner = steps.slice(4).flatMap((step) => step.read);
      out.push(...inner.map(([r, c]) => g[r][c]));
      film.add(
        "That finishes the outer ring. The ring inside it is read the same way, right, down, left and up, for as long as values are left.",
        ...picture(inner),
      );
      walked.push(...inner);
      film.add(
        `Every value has been read once. Return all ${out.length} of them, in the order they were read, as one list.`,
        grid(g, { label: "matrix", tones: toneCells(walked, "good") }),
        cells(out, { label: "answer", tones: tone(span(0, out.length - 1), "good") }),
      );
      film.add(
        "A single row is read left to right, and a single column from top to bottom. A single value is a list of one.",
        grid([[7, 8, 9]], { label: "one row", tones: toneCells([[0, 0], [0, 1], [0, 2]], "good") }),
        cells([7, 8, 9], { label: "answer", tones: tone([0, 1, 2], "good") }),
        grid([[4], [5], [6]], { label: "one column", tones: toneCells([[0, 0], [1, 0], [2, 0]], "good") }),
        cells([4, 5, 6], { label: "answer", tones: tone([0, 1, 2], "good") }),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const rows = 3;
      const cols = 4;
      const g = span(0, rows - 1).map((r) => span(0, cols - 1).map((c) => r * cols + c + 1));
      const steps = spiralSteps(rows, cols);
      const labels = { rowLabels: span(0, rows - 1), colLabels: span(0, cols - 1) };
      const edgeText = (e: Edges) => text("edges", `top ${e.top}, bottom ${e.bottom}, left ${e.left}, right ${e.right}`);
      const walked: [number, number][] = [];
      const out: number[] = [];
      const valuesOf = (spots: [number, number][]) => spots.map(([r, c]) => g[r][c]);
      film.add(
        "Keep four edges around the part of the grid not read yet: a top row, a bottom row, a left column and a right column. At the start they are the grid's own edges.",
        grid(g, { label: "matrix", ...labels }),
        edgeText(steps[0].before),
        cells([], { label: "read so far" }),
      );
      for (const step of steps) {
        const b = step.before;
        const e = step.after;
        const vals = valuesOf(step.read);
        let note = "";
        let extra: Record<string, Tone> = toneCells(step.read, "lit");
        if (step.skipped) {
          const again: [number, number][] =
            step.side === "bottom row"
              ? span(0, b.right - b.left).map((k) => [b.bottom, b.right - k] as [number, number])
              : span(0, b.bottom - b.top).map((k) => [b.bottom - k, b.left] as [number, number]);
          extra = toneCells(again, "hot");
          note =
            step.side === "bottom row"
              ? `Check before the bottom row: is top still at or above bottom? No. Top is ${b.top} and bottom is ${b.bottom}, so skip it. Without this check the walk would read ${listing(valuesOf(again))} a second time.`
              : `Check before the left column: is left still at or before right? No. Left is ${b.left} and right is ${b.right}, so skip it. Without this check the walk would read ${listing(valuesOf(again))} a second time.`;
        } else if (vals.length === 0) {
          note =
            step.side === "right column"
              ? `The right column, column ${b.right}, would run from row ${b.top} down to row ${b.bottom}. That is no rows at all, so nothing is read. Move the right edge in to column ${e.right}.`
              : `The left column, column ${b.left}, would run from row ${b.bottom} up to row ${b.top}. That is no rows at all, so nothing is read. Move the left edge in to column ${e.left}.`;
        } else if (step.side === "top row") {
          note = `Read the top row, row ${b.top}, from column ${b.left} to ${b.right}: ${listing(vals)}. That row is done, so move the top edge down to row ${e.top}.`;
        } else if (step.side === "right column") {
          note = `Read the right column, column ${b.right}, from row ${b.top} down to ${b.bottom}: ${listing(vals)}. Move the right edge in to column ${e.right}.`;
        } else if (step.side === "bottom row") {
          note = `Top is still at or above bottom, so a row is left. Read the bottom row, row ${b.bottom}, from column ${b.right} back to ${b.left}: ${listing(vals)}. Move the bottom edge up to row ${e.bottom}.`;
        } else {
          note = `Read the left column, column ${b.left}, from row ${b.bottom} up to ${b.top}: ${listing(vals)}. Move the left edge in to column ${e.left}.`;
        }
        out.push(...vals);
        film.add(
          note,
          grid(g, { label: "matrix", ...labels, tones: { ...toneCells(walked, "good"), ...extra } }),
          edgeText(e),
          cells(out, { label: "read so far", tones: { ...tone(span(0, out.length - vals.length - 1), "good"), ...tone(span(out.length - vals.length, out.length - 1), "lit") } }),
        );
        walked.push(...step.read);
      }
      const last = steps[steps.length - 1].after;
      film.add(
        last.top > last.bottom
          ? `Top (${last.top}) is now below bottom (${last.bottom}), so nothing is left to read and the loop stops. Every value was read exactly once: return the list.`
          : `Left (${last.left}) is now past right (${last.right}), so nothing is left to read and the loop stops. Every value was read exactly once: return the list.`,
        grid(g, { label: "matrix", ...labels, tones: toneCells(walked, "good") }),
        edgeText(last),
        cells(out, { label: "answer", tones: tone(span(0, out.length - 1), "good") }),
      );
      return film.frames;
    },
  },

  {
    id: "rotate-grid",
    tier: 4,
    table: "numbers",
    prep: ["grids", "lists", "big-o"],
    title: "Quarter Turn",
    blurb: "Turn a square grid a quarter turn clockwise.",
    fn: "rotate",
    starter: `def rotate(matrix):
    # Turn matrix a quarter turn clockwise, then return it.
    pass
`,
    statement: `You get a square grid, \`matrix\`: \`n\` rows, each holding \`n\` values. Turn it a quarter turn **clockwise**, the way a photo turns when you rotate it 90 degrees to the right, and return it.

After the turn:

- the top row becomes the right-hand column, read from top to bottom,
- the left-hand column, read from bottom to top, becomes the top row,
- in general, the value in row \`r\`, column \`c\` ends up in row \`c\`, column \`n - 1 - r\`.

The goal is to make the turn **in place**: move the values around inside the grid you were given, without building a second grid, and return that same grid. The tests can only check the grid you return, so a solution that builds a new grid also passes, but in place is what an interviewer will ask for.`,
    examples: [
      { call: "rotate([[5, 1], [7, 3]])", result: "[[7, 5], [3, 1]]", why: "The top row 5, 1 becomes the right-hand column." },
      {
        call: "rotate([[2, 4, 6], [8, 10, 12], [14, 16, 18]])",
        result: "[[14, 8, 2], [16, 10, 4], [18, 12, 6]]",
        why: "The left-hand column, read upward (14, 8, 2), becomes the top row.",
      },
      { call: "rotate([[9]])", result: "[[9]]" },
    ],
    constraints: [
      "1 <= n <= 200",
      "matrix has n rows, and each row has n values",
      "-100,000 <= matrix[r][c] <= 100,000",
      "Goal: turn it in place, with no second grid. The tests check only the result.",
    ],
    tests: [
      { args: [[[5, 1], [7, 3]]], expected: [[7, 5], [3, 1]], label: "a 2 by 2 grid" },
      { args: [[[2, 4, 6], [8, 10, 12], [14, 16, 18]]], expected: [[14, 8, 2], [16, 10, 4], [18, 12, 6]], label: "a 3 by 3 grid" },
      { args: [[[9]]], expected: [[9]], label: "a single value" },
      {
        args: [[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]]],
        expected: [[13, 9, 5, 1], [14, 10, 6, 2], [15, 11, 7, 3], [16, 12, 8, 4]],
        label: "a 4 by 4 grid",
        hidden: true,
      },
      {
        args: [[[11, 12, 13, 14, 15], [21, 22, 23, 24, 25], [31, 32, 33, 34, 35], [41, 42, 43, 44, 45], [51, 52, 53, 54, 55]]],
        expected: [[51, 41, 31, 21, 11], [52, 42, 32, 22, 12], [53, 43, 33, 23, 13], [54, 44, 34, 24, 14], [55, 45, 35, 25, 15]],
        label: "a 5 by 5 grid, the middle stays put",
        hidden: true,
      },
      {
        args: [[[5, 5, 0], [5, -2, 0], [7, 7, 7]]],
        expected: [[7, 5, 5], [7, -2, 5], [7, 0, 0]],
        label: "negative and repeated values",
        hidden: true,
      },
      {
        argsPy: "([[r * 200 + c for c in range(200)] for r in range(200)],)",
        expectedPy: "[[(199 - c) * 200 + r for c in range(200)] for r in range(200)]",
        label: "a 200 by 200 grid",
        hidden: true,
      },
    ],
    parSeconds: 780,
    pattern: "matrix",
    hints: {
      nudge: "Compare the turned grid with the original. Where does each row end up, and in what order? Is there a simpler rearrangement that turns rows into columns, even if they come out facing the wrong way?",
      blueprint: [
        "Let n be the number of rows. The grid is n by n.",
        "Flip it across the main diagonal, the one from the top-left corner to the bottom-right: for every row i and every column j greater than i, swap matrix[i][j] with matrix[j][i]. Rows become columns.",
        "Use only j greater than i. Visiting every pair swaps each one twice and puts the grid back as it was.",
        "The rows now come out mirrored. Reverse every row in place; row.reverse() does it.",
        "Return matrix. The same grid came in and goes out, and no second grid was made.",
      ],
    },
    debrief: {
      summary:
        "A quarter turn clockwise sends the value in row r, column c to row c, column n - 1 - r. Flipping across the main diagonal sends it to row c, column r, and reversing every row then moves column r to column n - 1 - r, so the two flips together make the turn. Interviewers ask for it in place because the grid might be an image with millions of pixels, where a second copy doubles the memory, and because it shows you can reason about where each index goes.",
      time: "O(n^2)",
      space: "O(1)",
      interviewTip:
        "Say the index rule first: row r, column c goes to row c, column n - 1 - r. Then give the two flips, or rotate four cells at a time in rings from the outside in, which is the other classic answer. Mention that a counterclockwise turn uses the same two flips in the other order: reverse each row first, then flip across the diagonal.",
    },
    demo: () => {
      const film = new Film();
      const n = 3;
      const before = letterGrid(n);
      const after = turned(before);
      const dest = ([r, c]: [number, number]): [number, number] => [c, n - 1 - r];
      const pair = (spots: [number, number][], note: string) =>
        film.add(
          note,
          grid(before, { label: "before", tones: toneCells(spots, "lit") }),
          grid(after, { label: "after the turn", tones: toneCells(spots.map(dest), "lit") }),
        );
      const names = (spots: [number, number][]) => listing(spots.map(([r, c]) => before[r][c]));
      film.add(
        `A square grid, ${n} rows by ${n} columns. Turn it a quarter turn clockwise, the way a photo turns when you rotate it to the right.`,
        grid(before, { label: "before" }),
      );
      const topRow = span(0, n - 1).map((c) => [0, c] as [number, number]);
      pair(topRow, `The top row, ${names(topRow)}, becomes the right-hand column, still reading from top to bottom.`);
      const leftUp = span(0, n - 1).map((k) => [n - 1 - k, 0] as [number, number]);
      pair(leftUp, `The left-hand column, read from the bottom up (${names(leftUp)}), becomes the top row.`);
      const bottomRow = span(0, n - 1).map((c) => [n - 1, c] as [number, number]);
      pair(bottomRow, `The bottom row, ${names(bottomRow)}, becomes the left-hand column.`);
      const middle: [number, number] = [(n - 1) / 2, (n - 1) / 2];
      pair([middle], `The middle value of an odd-sized grid, ${before[middle[0]][middle[1]]}, stays where it is.`);
      film.add(
        "Return the turned grid. The goal is to make the turn inside the grid you were given, moving values around without building a second grid.",
        grid(after, { label: "answer", tones: toneCells(span(0, n * n - 1).map((k) => [Math.floor(k / n), k % n] as [number, number]), "good") }),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const n = 4;
      const original = letterGrid(n);
      const g = original.map((row) => [...row]);
      const diagonal = toneCells(span(0, n - 1).map((i) => [i, i] as [number, number]), "cool");
      film.add(
        "Make the turn with two flips, both done inside the grid. First, flip it across the diagonal that runs from the top-left corner to the bottom-right. The diagonal itself stays put.",
        grid(g, { label: "matrix", tones: diagonal }),
      );
      const swapped: [number, number][] = [];
      for (let i = 0; i < n - 1; i++) {
        const now: [number, number][] = [];
        const names: string[] = [];
        for (let j = i + 1; j < n; j++) {
          names.push(`${g[i][j]} with ${g[j][i]}`);
          [g[i][j], g[j][i]] = [g[j][i], g[i][j]];
          now.push([i, j], [j, i]);
        }
        film.add(
          `Row ${i}: swap each value to the right of the diagonal with its mirror image below it: ${listing(names)}.`,
          grid(g, { label: "matrix", tones: { ...diagonal, ...toneCells(swapped, "dim"), ...toneCells(now, "lit") } }),
        );
        swapped.push(...now);
      }
      film.add(
        `The first flip is done, and rows have become columns: row 0 now reads ${listing(g[0])}. Only values right of the diagonal were swapped. Swapping every pair would swap each one twice and undo the flip.`,
        grid(g, { label: "matrix", tones: diagonal }),
      );
      for (let i = 0; i < n; i++) {
        g[i].reverse();
        film.add(
          i === 0
            ? `Second flip: reverse each row. Row 0 now reads ${listing(g[0])}.`
            : `Reverse row ${i}. It now reads ${listing(g[i])}.`,
          grid(g, {
            label: "matrix",
            tones: {
              ...toneCells(span(0, i * n - 1).map((k) => [Math.floor(k / n), k % n] as [number, number]), "good"),
              ...toneCells(span(0, n - 1).map((c) => [i, c] as [number, number]), "lit"),
            },
          }),
        );
      }
      film.add(
        `That is the quarter turn. The old top row, ${listing(original[0])}, is now the right-hand column. Only swaps were used, so no second grid was needed.`,
        grid(g, { label: "after", tones: toneCells(span(0, n - 1).map((r) => [r, n - 1] as [number, number]), "good") }),
        grid(original, { label: "before", tones: toneCells(span(0, n - 1).map((c) => [0, c] as [number, number]), "good") }),
      );
      return film.frames;
    },
  },

  {
    id: "max-xor-pair",
    tier: 5,
    table: "numbers",
    prep: ["binary-numbers", "sets", "dicts", "big-o"],
    title: "Largest XOR",
    blurb: "Pick two numbers from a list that give the largest XOR.",
    fn: "max_xor",
    starter: `def max_xor(nums):
    # Return the largest a ^ b for any a and b in nums.
    pass
`,
    statement: `XOR compares two numbers one binary place at a time, and puts a 1 in each place where their bits differ and a 0 where they match. In Python it is written \`a ^ b\`, so \`12 ^ 10\` compares \`1100\` with \`1010\` and gives \`0110\`, which is 6.

You get a list of whole numbers, \`nums\`. Return the largest value of \`a ^ b\` where \`a\` and \`b\` are both items of the list.

- \`a\` and \`b\` may be the same item. A number XOR itself is 0, so a list with one item returns 0.
- Every value is between 0 and \`2**31 - 1\`, so it fits in 31 binary places.

Lists hold up to 20,000 numbers, which is about 200 million pairs. Trying every pair runs out of time on the big inputs.`,
    examples: [
      { call: "max_xor([12, 10, 3])", result: "15", why: "12 is 1100 and 3 is 0011. Every place differs, so 12 ^ 3 is 1111, which is 15." },
      { call: "max_xor([8, 7, 15])", result: "15", why: "8 ^ 7 is 15. The biggest number does not have to be part of the best pair." },
      { call: "max_xor([5])", result: "0", why: "The only pair is 5 with itself." },
    ],
    constraints: ["1 <= len(nums) <= 20,000", "0 <= nums[i] <= 2**31 - 1 (2,147,483,647)"],
    tests: [
      { args: [[12, 10, 3]], expected: 15, label: "three small numbers" },
      { args: [[8, 7, 15]], expected: 15, label: "the biggest number is not in the best pair" },
      { args: [[5]], expected: 0, label: "a single number" },
      { args: [[6, 6, 6]], expected: 0, label: "every value the same", hidden: true },
      { args: [[0, 2147483647]], expected: 2147483647, label: "zero and the largest value", hidden: true },
      { args: [[17, 30, 44, 61, 5, 38, 12]], expected: 61, label: "seven numbers, the biggest not in the best pair", hidden: true },
      { args: [[2147483647, 2147483646, 2147483645]], expected: 3, label: "large values that share their top bits", hidden: true },
      {
        argsPy: "([pow(16807, i, 2147483647) for i in range(1, 20001)],)",
        expected: 2147483643,
        label: "20,000 numbers",
        hidden: true,
      },
      {
        argsPy: "([pow(48271, i, 2147483647) | 1073741824 for i in range(1, 20001)],)",
        expected: 1073741815,
        label: "20,000 numbers that all share the top bit",
        hidden: true,
      },
    ],
    parSeconds: 1200,
    pattern: "bits",
    hints: {
      nudge: "A 1 in a high binary place is worth more than all the places below it put together. So for each number, the best partner is the one that differs from it as high up as possible. What could you build once, so that every number can follow that rule in a few steps?",
      blueprint: [
        "Write each number as 31 bits, highest place first. A 1 in a higher place beats any mix of lower places, so a number's best partner differs from it in the highest place it can, then the next, and so on.",
        "Build a tree of bits. Each node has up to two children, one for a 0 and one for a 1; a dictionary or a two-item list works as a node. Insert every number by walking its bits from the top, adding children as needed.",
        "For each number, walk the tree from the top with a result that starts at 0. At each place, if the child for the opposite bit exists, step there and set that place to 1 in the result. If not, follow the same bit and leave the place at 0.",
        "After 31 steps the result is the largest XOR this number can make with anything in the list. Keep the largest result over all the numbers and return it.",
        "Each number costs 31 steps to insert and 31 to walk, so the work grows with the length of the list, not with the number of pairs.",
      ],
    },
    debrief: {
      summary:
        "Because a 1 in a higher place outweighs every lower place combined, the answer can be settled one bit at a time from the top. The tree of bits lets each number find, in 31 steps, the partner that differs from it as high up as possible. A second method uses the same idea with sets: keep the answer's top bits so far, and for each new place check with a set of the numbers' leading bits whether some pair can make that place a 1.",
      time: "O(31 * n), so O(n)",
      space: "O(31 * n) for the tree",
      interviewTip:
        "Say the pairwise version first, O(n^2), and why it fails at 20,000 numbers. Then make the key claim out loud: a 1 in a higher bit beats everything below it, so the bits can be chosen greedily from the top. Draw the bit tree for three or four small numbers before you code; it makes the step of going the opposite way clear.",
    },
    demo: () => {
      const film = new Film();
      const nums = [12, 10, 3];
      const width = 4;
      film.add(
        "You get a list of numbers. Here they are in binary, one per row, with each place's value along the top.",
        bitRows(nums, width, nums.map(String)),
      );
      const results: [string, number][] = [];
      for (let i = 0; i < nums.length; i++) {
        for (let j = i + 1; j < nums.length; j++) {
          const [a, b] = [nums[i], nums[j]];
          const differ = onesIn(bitsOf(a ^ b, width)).map((c) => placeValues(width)[c]);
          results.push([`${a} and ${b}`, a ^ b]);
          film.add(
            `${a} XOR ${b}: the bits differ in the ${listing(differ)} place${differ.length === 1 ? "" : "s"}, so the result is ${binary(a ^ b, width)}, which is ${a ^ b}.`,
            bitRows([a, b, a ^ b], width, [`${a}`, `${b}`, `${a} XOR ${b} = ${a ^ b}`], xorTones(a, b, width)),
          );
        }
      }
      const best = results.reduce((top, r) => (r[1] > top[1] ? r : top));
      film.add(
        `The largest result is ${best[1]}, from ${best[0]}. Return ${best[1]}.`,
        dict(results, { label: "pair and its XOR", tones: { [best[0]]: "good" } }),
        text("answer", best[1], "good"),
      );
      film.add(
        "A pair may use the same item twice, and a number XOR itself is 0. So a list with one number, like 5, returns 0.",
        bitRows([5, 5, 0], width, ["5", "5", "5 XOR 5 = 0"]),
        text("answer", 0, "good"),
      );
      const size = 20000;
      film.add(
        `Lists hold up to ${size.toLocaleString("en-US")} numbers, which makes about 200 million pairs. Trying every pair runs out of time on inputs that big.`,
        text(`pairs among ${size.toLocaleString("en-US")} numbers`, ((size * (size - 1)) / 2).toLocaleString("en-US")),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [5, 9, 14, 3];
      const width = 4;
      const places = placeValues(width);
      film.add(
        `Write every number with ${width} binary places, highest first. A 1 in a high place is worth more than all the places below it together: 8 is more than 4 + 2 + 1.`,
        bitRows(nums, width, nums.map(String)),
      );
      film.add(
        "So a number's best partner is the one that differs from it in the highest place possible, then in the next place, and so on. A tree of bits finds that partner in one step per place.",
        bitRows(nums, width, nums.map(String), toneCells([[0, 0], [1, 0], [2, 0], [3, 0]], "lit")),
      );
      const first = nums[0];
      const one = bitTree([first], width);
      film.add(
        `Put the numbers in a tree. From the top, a 0 bit steps left and a 1 bit steps right, so ${first}, which is ${binary(first, width)}, becomes a path of ${width} steps.`,
        tree(one.values, { label: "tree of bits", tones: Object.fromEntries(pathPrefixes(binary(first, width)).map((p) => [one.index.get(p)!, "lit" as Tone])) }),
        bitRows([first], width, [String(first)], toneCells(span(0, width - 1).map((c) => [0, c] as [number, number]), "lit")),
      );
      const full = bitTree(nums, width);
      film.add(
        `Add ${listing(nums.slice(1))} the same way. Numbers that start with the same bits share the start of their path.`,
        tree(full.values, { label: "tree of bits" }),
        bitRows(nums, width, nums.map(String)),
      );
      const x = nums[nums.length - 1];
      const walk = bestPartner(x, nums, width);
      const resultRow = (filled: number) => span(0, width - 1).map((d) => (d < filled ? (walk.steps[d].took !== walk.steps[d].bit ? 1 : 0) : ""));
      const progress = (filled: number, extra: Record<string, Tone> = {}) =>
        grid([bitsOf(x, width), resultRow(filled)], { rowLabels: [String(x), "result"], colLabels: places, tones: extra });
      film.add(
        `Now find the best partner for ${x}, which is ${binary(x, width)}. Start at the top. At each place, try to step the opposite way from ${x}'s bit, because a differing bit puts a 1 in the result.`,
        tree(full.values, { label: "tree of bits", tones: { 0: "lit" }, pointers: { here: 0 } }),
        progress(0),
      );
      walk.steps.forEach((step, d) => {
        const gained = step.took !== step.bit;
        const here = full.index.get(step.path)!;
        const pathTones: Record<number, Tone> = {};
        for (const p of pathPrefixes(step.path)) pathTones[full.index.get(p)!] = "good";
        pathTones[here] = "lit";
        film.add(
          gained
            ? `The ${step.place} place: ${x} has a ${step.bit}, and the ${step.took} branch exists. Take it. The bits differ here, so the result gets a 1 in the ${step.place} place.`
            : `The ${step.place} place: ${x} has a ${step.bit}, but no number down this path has a ${step.want} here. Follow the ${step.took} branch. The result gets a 0 in the ${step.place} place.`,
          tree(full.values, { label: "tree of bits", tones: pathTones, pointers: { here } }),
          progress(d + 1, { [at(0, d)]: "lit", [at(1, d)]: gained ? "good" : "dim" }),
        );
      });
      const leafTones: Record<number, Tone> = {};
      for (const p of pathPrefixes(binary(walk.partner, width))) leafTones[full.index.get(p)!] = "good";
      film.add(
        `The path ends at ${walk.partner}, which is ${binary(walk.partner, width)}. ${x} XOR ${walk.partner} is ${walk.value}, and no number in the list does better with ${x}.`,
        tree(full.values, { label: "tree of bits", tones: leafTones }),
        bitRows([x, walk.partner, walk.value], width, [`${x}`, `${walk.partner}`, `${x} XOR ${walk.partner} = ${walk.value}`], xorTones(x, walk.partner, width)),
      );
      const all = nums.map((y) => ({ y, ...bestPartner(y, nums, width) }));
      const best = Math.max(...all.map((r) => r.value));
      const entries: [number, string][] = all.map((r) => [r.y, `${r.value} with ${r.partner}`]);
      const bestTones: Record<string, Tone> = {};
      for (const r of all) if (r.value === best) bestTones[String(r.y)] = "good";
      film.add(
        `Do the same walk for every number and keep the largest result. Each walk takes one step per place, ${width} here and 31 on the real inputs, however long the list is.`,
        dict(entries, { label: "number: its best XOR and partner", tones: bestTones }),
      );
      film.add(
        `The largest result is ${best}. Return ${best}.`,
        dict(entries, { label: "number: its best XOR and partner", tones: bestTones }),
        text("answer", best, "good"),
      );
      return film.frames;
    },
  },
];
