import type { Level } from "../types";
import { Film, cells, chars, dict, intervals, text, tone, span } from "@/lib/viz";
import type { CellsPart, Tone } from "@/lib/viz";

/** "3 - 4" or "3 + 5": adding n to a, written the way a person would say it. */
const plus = (a: number, n: number): string => `${a} ${n < 0 ? "-" : "+"} ${Math.abs(n)}`;

/** "1 time", "3 times". */
const times = (n: number): string => (n === 1 ? "1 time" : `${n} times`);

/** "a, b and c". */
const listOf = (items: (string | number)[]): string =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/** An interval the way Python prints it: "[1, 5]". */
const pair = ([start, end]: [number, number]): string => `[${start}, ${end}]`;

/**
 * Tier 3: Ramps. Medium.
 * Each problem has a slow, obvious answer and a fast one that hangs on a single idea.
 * Every level here has a hidden test sized so that only the fast one finishes.
 */
export const tier3: Level[] = [
  {
    id: "max-subarray",
    tier: 3,
    title: "Maximum Subarray",
    blurb: "Find the run of neighbours with the largest sum.",
    fn: "max_subarray",
    starter: `def max_subarray(nums):
    # Return the largest sum of any contiguous, non-empty run of nums.
    pass
`,
    statement: `Return the largest sum you can get by adding up a contiguous run of numbers in \`nums\`.

A run is a stretch of neighbours with no gaps: pick a start position and an end position, and take everything from one to the other. A run must hold at least one number, so it can never be empty.

Return the sum as an integer, not the run itself. Numbers can be negative. If **every** number is negative, the best run is the single largest number.

Watch the clock on the long test. Adding up every possible run one at a time is far too slow for 100,000 numbers.`,
    examples: [
      { call: "max_subarray([3, -4, 5, -1, 2, -7, 1])", result: "6", why: "The run 5, -1, 2 adds up to 6. No other run beats it." },
      { call: "max_subarray([-3, -1, -4])", result: "-1", why: "Every number is negative, so the best run is the single number -1." },
      { call: "max_subarray([2, 3, 1])", result: "6", why: "Nothing is negative, so take the whole list." },
    ],
    constraints: ["1 <= len(nums) <= 100,000", "-10,000 <= nums[i] <= 10,000", "The run must contain at least one number."],
    tests: [
      { args: [[3, -4, 5, -1, 2, -7, 1]], expected: 6, label: "the best run sits in the middle" },
      { args: [[-3, -1, -4]], expected: -1, label: "all negative numbers" },
      { args: [[7]], expected: 7, label: "a single number" },
      { args: [[1, 2, 3, 4]], expected: 10, label: "all positive, so take the whole list", hidden: true },
      { args: [[-5]], expected: -5, label: "one negative number", hidden: true },
      { args: [[4, -1, 4]], expected: 7, label: "a small dip worth crossing", hidden: true },
      { args: [[5, -9, 6]], expected: 6, label: "a big drop worth restarting after", hidden: true },
      { args: [[-2, 0, -1]], expected: 0, label: "a zero among negatives", hidden: true },
      {
        // 100,000 pseudo-random numbers from -100 to 100. The answer was computed by the
        // reference solution and confirmed with a separate prefix-sum method.
        argsPy: "(lambda r: ([r.randint(-100, 100) for _ in range(100000)],))(__import__('random').Random(7))",
        expected: 17120,
        label: "100,000 numbers, too many to try every run",
        hidden: true,
      },
    ],
    parSeconds: 480,
    pattern: "dp",
    hints: {
      nudge: "A run that adds up to less than zero can only drag down whatever comes after it. Think about what you should do with a run like that.",
      blueprint: [
        "Walk the list once, carrying two numbers: the best sum of a run that ends exactly at the current position, and the best sum seen anywhere so far.",
        "Start both as the first number, not as 0. Starting at 0 returns 0 for a list where every number is negative.",
        "For each later number, choose between extending the run that ended just before it and starting a fresh run at this number. Keep whichever sum is larger.",
        "Starting fresh wins exactly when the earlier run had fallen below zero.",
        "After each step, raise the best-anywhere number if the current run beats it.",
        "Return the best-anywhere number when the walk ends.",
      ],
    },
    debrief: {
      summary:
        "Every run ends somewhere, so the best run overall is the best of the best runs ending at each position. The best run ending here depends only on the best run ending one step back: extend it if it helps, drop it if it has gone negative. That replaces a pile of overlapping sums with one pass and two variables.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "This is Kadane's algorithm, and it helps to say the name. Point out that you start from the first number rather than 0 so an all-negative list works, then offer to track the start and end positions in case they want the run itself.",
    },
    demo: () => {
      const film = new Film();
      const nums = [3, -4, 5, -1, 2, -7, 1];
      const sumOf = (lo: number, hi: number) => nums.slice(lo, hi + 1).reduce((a, b) => a + b, 0);
      const spell = (lo: number, hi: number) => nums.slice(lo + 1, hi + 1).reduce((s, n) => `${s} ${n < 0 ? "-" : "+"} ${Math.abs(n)}`, String(nums[lo]));
      film.add(
        "A run is a group of neighbours with no gaps. Every run has a sum. The job is to find the largest sum any run can reach.",
        cells(nums, { label: "nums", index: true }),
      );
      let best = -Infinity;
      for (const [lo, hi] of [[0, 0], [0, 2], [2, 2], [2, 4], [2, 5], [0, 6]]) {
        const total = sumOf(lo, hi);
        const wins = total > best;
        if (wins) best = total;
        const what =
          lo !== hi
            ? `The run from position ${lo} to position ${hi}: ${spell(lo, hi)} = ${total}.`
            : lo === 0
              ? `A run can be a single number. This one is worth ${total}.`
              : `Leave out everything before position ${lo}. The ${total} on its own is a run worth ${total}.`;
        film.add(
          `${what} ${wins ? "That is the best so far." : `That does not beat ${best}.`}`,
          cells(nums, { label: "nums", index: true, tones: tone(span(lo, hi), wins ? "lit" : "hot") }),
          text("this run", total, wins ? "lit" : "hot"),
          text("best so far", best, "good"),
        );
      }
      // The real answer, found the slow way by trying every run. The demo never shows a faster method.
      let top = nums[0];
      let topLo = 0;
      let topHi = 0;
      for (let lo = 0; lo < nums.length; lo++) {
        for (let hi = lo; hi < nums.length; hi++) {
          if (sumOf(lo, hi) > top) [top, topLo, topHi] = [sumOf(lo, hi), lo, hi];
        }
      }
      film.add(
        `Trying every possible run confirms it. Nothing beats the run from position ${topLo} to position ${topHi}. Return its sum, ${top}.`,
        cells(nums, { label: "nums", index: true, tones: tone(span(topLo, topHi), "good") }),
        text("answer", top, "good"),
      );
      const neg = [-3, -1, -4];
      const least = Math.max(...neg);
      film.add(
        "When every number is negative, the run still has to contain something. The best you can do is the single largest number.",
        cells(neg, { label: "nums", index: true, tones: { ...tone(span(0, neg.length - 1), "dim"), [neg.indexOf(least)]: "good" } }),
        text("answer", least, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [3, -4, 5, -1, 2, -7, 1];
      let here = nums[0];
      let best = nums[0];
      let start = 0;
      let bestLo = 0;
      let bestHi = 0;
      film.add(
        "Walk the list once, carrying two numbers: the best sum of a run that ends exactly where you stand, and the best sum seen anywhere. Both start as the first number.",
        cells(nums, { label: "nums", index: true, pointers: { i: 0 }, tones: { 0: "cool" } }),
        text("best run ending here", here, "cool"),
        text("best anywhere", best, "good"),
      );
      for (let i = 1; i < nums.length; i++) {
        const n = nums[i];
        const extended = here + n;
        const fresh = n > extended;
        film.add(
          `Next is ${n}. Extending the run gives ${plus(here, n)} = ${extended}. Starting fresh gives ${n}. Keep the larger.`,
          cells(nums, { label: "nums", index: true, pointers: { i }, tones: { ...tone(span(start, i - 1), "cool"), [i]: "lit" } }),
          text("best run ending here", here, "cool"),
          text("best anywhere", best, "good"),
        );
        const sunk = here;
        const dropped = fresh ? span(start, i - 1) : [];
        if (fresh) start = i;
        here = fresh ? n : extended;
        const record = here > best;
        if (record) [best, bestLo, bestHi] = [here, start, i];
        film.add(
          (fresh
            ? `The old run had sunk to ${sunk}. A run below zero only drags down whatever follows it, so drop it and start a new run at ${n}.`
            : `Extending wins, so ${n} joins the run. The run now adds up to ${here}.`) + (record ? " That is a new best anywhere." : ` The best anywhere stays ${best}.`),
          cells(nums, { label: "nums", index: true, pointers: { i }, tones: { ...tone(dropped, "hot"), ...tone(span(start, i), record ? "good" : "cool") } }),
          text("best run ending here", here, record ? "good" : "cool"),
          text("best anywhere", best, "good"),
        );
      }
      film.add(
        `The walk is over after one pass. The best anywhere is ${best}, from the run at positions ${bestLo} to ${bestHi}. No run was ever added up from scratch.`,
        cells(nums, { label: "nums", index: true, tones: tone(span(bestLo, bestHi), "good") }),
        text("best run ending here", here, "dim"),
        text("best anywhere", best, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "longest-unique-substring",
    tier: 3,
    title: "Longest Stretch Without Repeats",
    blurb: "How far can you read before a character repeats?",
    fn: "longest_unique",
    starter: `def longest_unique(s):
    # Return the length of the longest stretch of s with no repeated character.
    pass
`,
    statement: `Return the length of the longest stretch of \`s\` in which no character appears more than once.

A stretch is a run of neighbouring characters with no gaps, also called a substring. Every character counts: spaces, digits and punctuation are characters too, and an uppercase letter is a different character from its lowercase version.

Return the length as an integer, not the stretch itself. An empty string has no characters, so its answer is \`0\`.

Watch the clock on the long test. Restarting the search from every position is too slow when the clean stretches are thousands of characters long.`,
    examples: [
      { call: `longest_unique("letterbox")`, result: "6", why: `"terbox" has six different characters.` },
      { call: `longest_unique("aaaa")`, result: "1", why: "Any stretch of two or more repeats the a." },
      { call: `longest_unique("")`, result: "0" },
    ],
    constraints: ["0 <= len(s) <= 100,000", "s can contain any characters, not only letters."],
    tests: [
      { args: ["pwwkew"], expected: 3, label: "the best stretch starts after a doubled letter" },
      { args: ["aaaa"], expected: 1, label: "one character over and over" },
      { args: [""], expected: 0, label: "the empty string" },
      { args: ["abba"], expected: 2, label: "an old repeat must not pull the start backwards", hidden: true },
      { args: ["xyxz"], expected: 3, label: "after a repeat, keep the characters that came after it", hidden: true },
      { args: ["runtime"], expected: 7, label: "no repeats, so the whole string counts", hidden: true },
      { args: ["Aa aA"], expected: 3, label: "capitals and spaces are characters too", hidden: true },
      {
        // 5,000 pseudo-random characters over 63 symbols. Reference answer, confirmed by brute force.
        argsPy:
          "(lambda r: (''.join(r.choice('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ') for _ in range(5000)),))(__import__('random').Random(7))",
        expected: 32,
        label: "5,000 mixed characters",
        hidden: true,
      },
      {
        // 25,000 different characters, written out twice. Any 25,000 in a row are all different
        // and any 25,001 in a row repeat one, so the answer is 25,000 by construction.
        argsPy: "(''.join(map(chr, range(256, 25256))) * 2,)",
        expected: 25000,
        label: "50,000 characters with very long clean stretches",
        hidden: true,
      },
    ],
    parSeconds: 600,
    pattern: "window",
    hints: {
      nudge: "When a repeat shows up, you do not have to throw the whole stretch away. Only the part up to and including the earlier copy of that character has to go.",
      blueprint: [
        "Keep a window: a stretch of the string that you know has no repeats. Track the position where it starts.",
        "Keep a dictionary that remembers the last position where each character was seen.",
        "Walk through the string one character at a time. Each new character joins the right side of the window.",
        "If that character was last seen inside the window, move the start to one position past the earlier copy.",
        "If it was last seen before the start, leave the start alone. Jumping back there would move the window backwards and let old repeats in.",
        "Record the character's new position, measure the window, and keep the longest length you have seen.",
      ],
    },
    debrief: {
      summary:
        "The window only ever moves forward. Each character enters it once, and the dictionary says in one lookup how far the start must jump to push a repeat out. Nothing is rescanned, so the work grows in step with the length of the string.",
      time: "O(n)",
      space: "O(k), where k is the number of different characters",
      interviewTip:
        'Trace "abba" before you call it done. The second a was last seen at position 0, which is already behind the window, and code that jumps the start back to position 1 reports 3 instead of 2.',
    },
    demo: () => {
      const film = new Film();
      const s = "letterbox";
      /** Positions of the first clashing pair inside s[lo..hi], or null when every character differs. */
      const clash = (lo: number, hi: number): [number, number] | null => {
        for (let j = lo; j <= hi; j++) {
          for (let i = lo; i < j; i++) if (s[i] === s[j]) return [i, j];
        }
        return null;
      };
      film.add(
        "The text is a row of characters. A stretch is any run of neighbours. You want the longest stretch in which no character appears twice.",
        chars(s, { label: "s", index: true }),
      );
      let best = 0;
      for (const [lo, hi] of [[0, 2], [0, 3], [2, 8], [3, 8]]) {
        const piece = s.slice(lo, hi + 1);
        const hit = clash(lo, hi);
        const len = hi - lo + 1;
        if (!hit && len > best) best = len;
        film.add(
          hit
            ? `"${piece}" contains "${s[hit[0]]}" twice, so it does not count, however long it is.`
            : `"${piece}" has ${len} characters and no repeats. It counts, with a length of ${len}.`,
          chars(s, {
            label: "s",
            index: true,
            tones: hit ? { ...tone(span(lo, hi), "lit"), [hit[0]]: "hot", [hit[1]]: "hot" } : tone(span(lo, hi), "good"),
          }),
          text("longest clean stretch", best, hit ? undefined : "good"),
        );
      }
      // The real answer, found the slow way by trying every stretch.
      let top = 0;
      let topLo = 0;
      for (let lo = 0; lo < s.length; lo++) {
        for (let hi = lo; hi < s.length; hi++) {
          if (!clash(lo, hi) && hi - lo + 1 > top) [top, topLo] = [hi - lo + 1, lo];
        }
      }
      film.add(
        `No clean stretch is longer than "${s.slice(topLo, topLo + top)}". Return its length, ${top}.`,
        chars(s, { label: "s", index: true, tones: tone(span(topLo, topLo + top - 1), "good") }),
        text("answer", top, "good"),
      );
      film.add(
        "When the text is one character over and over, every stretch of two or more repeats it. The longest clean stretch is a single character.",
        chars("aaaa", { label: "s", index: true, tones: { 0: "good" } }),
        text("answer", 1, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const s = "abcbad";
      const last = new Map<string, number>([[s[0], 0]]);
      let start = 0;
      let best = 1;
      let bestLo = 0;
      film.add(
        "Keep a window: a stretch known to have no repeats. start marks its left edge and i marks the newest character. A notebook records where each character was last seen. The first character opens the window.",
        chars(s, { label: "s", index: true, pointers: { start, i: 0 }, tones: { 0: "cool" } }),
        dict([...last], { label: "last seen at", tones: { [s[0]]: "lit" } }),
        text("longest so far", best),
      );
      for (let i = 1; i < s.length; i++) {
        const ch = s[i];
        const prev = last.get(ch) ?? -1;
        const known = prev >= 0;
        const inside = prev >= start;
        const looking: Record<number, Tone> = { ...tone(span(start, i - 1), "cool"), [i]: "lit" };
        if (inside) looking[prev] = "hot";
        film.add(
          !known
            ? `"${ch}" is not in the notebook, so it has not appeared before. It can join the window.`
            : inside
              ? `"${ch}" was last seen at position ${prev}. That is inside the window, so the window now holds a repeat.`
              : `"${ch}" was last seen at position ${prev}, but the window starts at ${start}. That old copy is already outside, so this is not a repeat.`,
          chars(s, { label: "s", index: true, pointers: { start, i }, tones: looking }),
          dict([...last], { label: "last seen at", tones: known ? { [ch]: inside ? "hot" : "dim" } : {} }),
          text("longest so far", best),
        );
        if (inside) start = prev + 1;
        last.set(ch, i);
        const len = i - start + 1;
        const record = len > best;
        if (record) [best, bestLo] = [len, start];
        film.add(
          (inside
            ? `Move start to position ${start}, one step past the old "${ch}". The window is clean again and holds ${len} characters.`
            : known
              ? `start stays at ${start}. Jumping it back to position ${prev + 1} would drag the window backwards and let old repeats in. The window grows to ${len}.`
              : `The window grows to ${len} characters.`) + (record ? " That is a new longest." : ""),
          chars(s, { label: "s", index: true, pointers: { start, i }, tones: tone(span(start, i), record ? "good" : "cool") }),
          dict([...last], { label: "last seen at", tones: { [ch]: "lit" } }),
          text("longest so far", best, record ? "good" : undefined),
        );
      }
      film.add(
        `One pass and the walk is over. The longest clean window was "${s.slice(bestLo, bestLo + best)}", so the answer is ${best}. start never moved backwards.`,
        chars(s, { label: "s", index: true, tones: tone(span(bestLo, bestLo + best - 1), "good") }),
        dict([...last], { label: "last seen at" }),
        text("longest so far", best, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "group-anagrams",
    tier: 3,
    title: "Group the Anagrams",
    blurb: "Put words made of the same letters together.",
    fn: "group_anagrams",
    starter: `def group_anagrams(words):
    # Return a list of groups. Each group is a list of words that are anagrams of each other.
    pass
`,
    statement: `Two words are anagrams when one can be rearranged into the other. They use exactly the same letters, the same number of times each, like \`"stop"\` and \`"pots"\`.

Split \`words\` into groups so that every word ends up with all of its anagrams. Return a list of groups, where each group is a list of words.

- Every word from the input lands in exactly one group. A word that appears twice in the input appears twice in its group.
- A word with no anagram partner is a group of one.
- The empty string \`""\` is a valid word. Its only anagrams are other empty strings.
- The groups can come in any order, and so can the words inside a group.
- An empty input returns an empty list.`,
    examples: [
      {
        call: `group_anagrams(["stop", "car", "pots", "arc", "dog", "tops"])`,
        result: `[["stop", "pots", "tops"], ["car", "arc"], ["dog"]]`,
        why: "Any order of groups, and of words inside a group, is accepted.",
      },
      { call: `group_anagrams([""])`, result: `[[""]]`, why: "The empty string is a word, so it gets a group." },
      { call: "group_anagrams([])", result: "[]" },
    ],
    constraints: ["0 <= len(words) <= 30,000", "0 <= len(word) <= 20", "Words contain lowercase letters a to z only."],
    comparator: "unordered_nested",
    tests: [
      {
        args: [["stop", "car", "pots", "arc", "dog", "tops"]],
        expected: [["stop", "pots", "tops"], ["car", "arc"], ["dog"]],
        label: "three groups of different sizes",
      },
      { args: [[]], expected: [], label: "an empty list" },
      { args: [[""]], expected: [[""]], label: "the empty string is a word" },
      { args: [["one", "two", "six"]], expected: [["one"], ["two"], ["six"]], label: "no word has a partner", hidden: true },
      { args: [["ab", "ba", "ab"]], expected: [["ab", "ba", "ab"]], label: "a repeated word stays repeated", hidden: true },
      { args: [["aab", "abb", "aba", "bba"]], expected: [["aab", "aba"], ["abb", "bba"]], label: "same letters, different counts", hidden: true },
      { args: [["ad", "bc", "da", "cb"]], expected: [["ad", "da"], ["bc", "cb"]], label: "different letters whose codes add up the same", hidden: true },
      { args: [["", "a", "", "b", "a"]], expected: [["", ""], ["a", "a"], ["b"]], label: "empty strings and single letters", hidden: true },
      {
        // 13,000 four-letter words with all-different letters, followed by each one reversed.
        // Every word's only partner is its own reverse, so the groups are known by construction.
        argsPy:
          "(lambda ws: (ws + [w[::-1] for w in ws],))([''.join(c) for c in __import__('itertools').islice(__import__('itertools').combinations('abcdefghijklmnopqrstuvwxyz', 4), 13000)])",
        expectedPy:
          "[[w, w[::-1]] for w in (''.join(c) for c in __import__('itertools').islice(__import__('itertools').combinations('abcdefghijklmnopqrstuvwxyz', 4), 13000))]",
        label: "26,000 words that form 13,000 pairs",
        hidden: true,
      },
    ],
    parSeconds: 540,
    pattern: "hashmap",
    hints: {
      nudge: "Anagrams look different, but there is a way to rewrite a word so that all of its anagrams come out identical. Think about what you could do to its letters.",
      blueprint: [
        "Find a label that is the same for every anagram of a word. Putting the word's letters in alphabetical order works: stop, pots and tops all become opst.",
        "Make a dictionary that maps each label to a list of words.",
        "Go through the words once. Work out each word's label and add the word to that label's list, creating the list the first time the label appears.",
        "Return the lists from the dictionary as one list of groups.",
        "Do not compare each word against every other word. With thousands of words that is millions of comparisons, and the dictionary does the matching for you.",
      ],
    },
    debrief: {
      summary:
        "Sorting a word's letters gives a label that every one of its anagrams shares and no other word has. With that label as a dictionary key, each word finds its group in one lookup instead of being compared against every group so far.",
      time: "O(n * k log k) for n words of up to k letters",
      space: "O(n * k)",
      interviewTip:
        "Say what your dictionary key is and why two anagrams must produce the same one. Then mention the other common key, a count of each of the 26 letters, which skips the sort and costs O(k) per word.",
    },
    demo: () => {
      const film = new Film();
      const words = ["stop", "car", "pots", "arc", "dog", "tops"];
      // Work out who belongs together up front. The frames show the result, not the method.
      const found = new Map<string, number[]>();
      words.forEach((w, i) => {
        const letters = [...w].sort().join("");
        found.set(letters, [...(found.get(letters) ?? []), i]);
      });
      const palette: Tone[] = ["good", "cool", "lit"];
      film.add(
        "Six words. Some are built from exactly the same letters in a different order. Those words are anagrams of each other.",
        cells(words, { label: "words" }),
      );
      const tones: Record<number, Tone> = {};
      const rows: CellsPart[] = [];
      [...found.values()].forEach((members, g) => {
        const colour = palette[g % palette.length];
        for (const i of members) tones[i] = colour;
        const names = members.map((i) => words[i]);
        rows.push(cells(names, { label: `group ${g + 1}`, tones: tone(span(0, names.length - 1), colour) }));
        film.add(
          names.length > 1
            ? `${listOf(names.map((n) => `"${n}"`))} are ${names.length === 2 ? "both" : "all"} built from the letters ${[...names[0]].join(", ")}. They go in the same group.`
            : `"${names[0]}" shares its letters with no other word. It still gets a group, all to itself.`,
          cells(words, { label: "words", tones: { ...tones } }),
          ...rows,
        );
      });
      film.add(
        "Return the groups as a list of lists. The groups can be in any order, and so can the words inside each one.",
        cells(words, { label: "words", tones: { ...tones } }),
        ...rows,
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const words = ["stop", "car", "pots", "arc", "dog", "tops"];
      const table = new Map<string, string[]>();
      const entries = (): [string, string][] => [...table].map(([label, list]) => [label, list.join(", ")]);
      film.add(
        "Anagrams turn identical once their letters are put in alphabetical order. Use that sorted spelling as a label, and keep a table from each label to the words that carry it.",
        cells(words, { label: "words" }),
      );
      words.forEach((w, i) => {
        const label = [...w].sort().join("");
        const known = table.has(label);
        film.add(
          `Sort the letters of "${w}" and you get "${label}". ${known ? "That label is already in the table." : "No word so far has produced that label."}`,
          cells(words, { label: "words", pointers: { i }, tones: { ...tone(span(0, i - 1), "dim"), [i]: "lit" } }),
          text("letters sorted", label, "lit"),
          // The table is empty before the first word is filed, so it is left out of that one frame.
          ...(table.size ? [dict(entries(), { label: "label and its words", tones: known ? { [label]: "cool" } : {} })] : []),
        );
        table.set(label, [...(table.get(label) ?? []), w]);
        film.add(
          known
            ? `Add "${w}" to the list under "${label}". One lookup found its group, with no comparing against other words.`
            : `Start a new list under "${label}" and put "${w}" in it.`,
          cells(words, { label: "words", pointers: { i }, tones: { ...tone(span(0, i - 1), "dim"), [i]: "good" } }),
          text("letters sorted", label, "good"),
          dict(entries(), { label: "label and its words", tones: { [label]: "good" } }),
        );
      });
      const allGood: Record<string, Tone> = {};
      for (const label of table.keys()) allGood[label] = "good";
      film.add(
        `Every word is filed after one pass. The lists in the table are the answer: ${table.size} groups.`,
        cells(words, { label: "words", tones: tone(span(0, words.length - 1), "dim") }),
        text("groups", table.size, "good"),
        dict(entries(), { label: "label and its words", tones: allGood }),
      );
      return film.frames;
    },
  },

  {
    id: "product-except-self",
    tier: 3,
    title: "Product of the Others",
    blurb: "Multiply everything except the number you are standing on.",
    fn: "product_except_self",
    starter: `def product_except_self(nums):
    # Return a list where position i holds the product of every number except nums[i].
    pass
`,
    statement: `Return a new list the same length as \`nums\`. Position \`i\` of the new list holds the product of every number in \`nums\` **except** \`nums[i]\`.

Solve it **without division**. Multiplying everything together and then dividing by each number looks like a shortcut, but it breaks as soon as the list contains a zero, and the tests contain zeros.

The list always has at least two numbers. Numbers can be negative or zero.

Watch the clock on the long test. Multiplying the whole list again for every position is too slow for 100,000 numbers.`,
    examples: [
      { call: "product_except_self([2, 3, 4, 5])", result: "[60, 40, 30, 24]", why: "60 is 3 x 4 x 5, 40 is 2 x 4 x 5, and so on." },
      { call: "product_except_self([4, 0, 5])", result: "[0, 20, 0]", why: "Only the zero's own position leaves the zero out." },
    ],
    constraints: ["2 <= len(nums) <= 100,000", "-30 <= nums[i] <= 30", "Long lists use only tiny numbers, so no product grows out of hand."],
    tests: [
      { args: [[2, 3, 4, 5]], expected: [60, 40, 30, 24], label: "four positive numbers" },
      { args: [[4, 0, 5]], expected: [0, 20, 0], label: "one zero" },
      { args: [[3, 7]], expected: [7, 3], label: "two numbers trade places" },
      { args: [[0, 4, 0, 2]], expected: [0, 0, 0, 0], label: "two zeros make every product zero", hidden: true },
      { args: [[-1, 2, -3, 4]], expected: [-24, 12, -8, 6], label: "negative numbers", hidden: true },
      { args: [[0, 3, 5]], expected: [15, 0, 0], label: "a zero at the front", hidden: true },
      { args: [[-2, 5, 0]], expected: [0, 0, -10], label: "a zero at the end, next to a negative", hidden: true },
      { args: [[1, 1, 1, 1]], expected: [1, 1, 1, 1], label: "all ones", hidden: true },
      {
        // 100,000 numbers: mostly 1 and -1, plus forty 2s, so the largest product is 2 to the 40th.
        // This input has no zeros, so the expected list is known by construction: the total
        // product divided by each number. (Checked against the reference solution as well.)
        argsPy: "([2 if i % 2500 == 0 else -1 if i % 3 == 0 or i % 7 == 0 else 1 for i in range(100000)],)",
        expectedPy:
          "(lambda nums: (lambda total: [total // x for x in nums])(__import__('math').prod(nums)))([2 if i % 2500 == 0 else -1 if i % 3 == 0 or i % 7 == 0 else 1 for i in range(100000)])",
        label: "100,000 small numbers",
        hidden: true,
      },
    ],
    parSeconds: 600,
    pattern: "prefix",
    hints: {
      nudge: "Leaving one number out splits the list into two pieces: everything to its left and everything to its right. Think about how those two products change when you step one position over.",
      blueprint: [
        "Make an answer list of the same length, filled with 1s.",
        "Walk left to right with a running product that starts at 1. At each position, write the running product into the answer first, then multiply the running product by the number at that position.",
        "Each answer now holds the product of everything to its left.",
        "Walk right to left with a second running product that also starts at 1. At each position, multiply the answer by this running product, then multiply the running product by the number at that position.",
        "Each answer is now its left side times its right side, which is everything except itself. Zeros need no special handling.",
      ],
    },
    debrief: {
      summary:
        "Everything except position i is everything to its left times everything to its right. A running product gives all the left sides in one pass, and a second pass from the other end gives all the right sides. No division happens anywhere, so a zero is just another number.",
      time: "O(n)",
      space: "O(1) beyond the answer list",
      interviewTip:
        "If you reach for division, the next question is what happens with one zero, then with two. Skip that trap: describe the left pass and the right pass, and point out that the answer list itself holds the left products, so no extra lists are needed.",
    },
    demo: () => {
      const film = new Film();
      const nums = [2, 3, 4, 5];
      const others = (list: number[], skip: number) => list.filter((_, j) => j !== skip);
      const multiply = (list: number[]) => list.reduce((a, b) => a * b, 1);
      const answer: (number | string)[] = nums.map(() => "?");
      film.add(
        "Each position of the answer gets the product of all the other numbers. The number sitting at that position is the one left out.",
        cells(nums, { label: "nums", index: true }),
        cells(answer, { label: "answer" }),
      );
      nums.forEach((n, i) => {
        const rest = others(nums, i);
        answer[i] = multiply(rest);
        film.add(
          `Position ${i}: leave out the ${n} and multiply the rest. ${rest.join(" x ")} = ${answer[i]}.`,
          cells(nums, { label: "nums", index: true, tones: { ...tone(span(0, nums.length - 1), "lit"), [i]: "dim" } }),
          cells(answer, { label: "answer", tones: { ...tone(span(0, i - 1), "good"), [i]: "lit" } }),
        );
      });
      const withZero = [4, 0, 5];
      const zeroAt = withZero.indexOf(0);
      const zeroAnswer = withZero.map((_, i) => multiply(others(withZero, i)));
      film.add(
        `A zero changes the picture. Every product that includes the zero is 0. Only the zero's own position leaves it out, so only that position gets a real product: ${others(withZero, zeroAt).join(" x ")} = ${zeroAnswer[zeroAt]}.`,
        cells(withZero, { label: "nums", index: true, tones: { [zeroAt]: "hot" } }),
        cells(zeroAnswer, { label: "answer", tones: { ...tone(span(0, withZero.length - 1), "dim"), [zeroAt]: "good" } }),
      );
      film.add(
        `This is why the divide-the-total shortcut is ruled out. The total here is ${multiply(withZero)}, and nothing you divide it by brings back the ${zeroAnswer[zeroAt]}.`,
        cells(withZero, { label: "nums", index: true, tones: { [zeroAt]: "hot" } }),
        cells(zeroAnswer, { label: "answer", tones: { [zeroAt]: "good" } }),
        text("total product", multiply(withZero), "hot"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [2, 3, 4, 5];
      const n = nums.length;
      const answer: (number | string)[] = nums.map(() => "?");
      const lefts: number[] = [];
      film.add(
        "Split the job in two. Everything except position i is everything to its left times everything to its right. Collect all the left sides first, then all the right sides.",
        cells(nums, { label: "nums", index: true }),
        cells(answer, { label: "answer" }),
      );
      let left = 1;
      for (let i = 0; i < n; i++) {
        answer[i] = left;
        lefts.push(left);
        const next = left * nums[i];
        const then = i < n - 1 ? `Then multiply the running product by ${nums[i]} to get ${next}, ready for the next position.` : "That was the last position, so the left pass is done.";
        film.add(
          i === 0
            ? `Nothing sits left of position 0, so its left side is 1, the number that changes nothing when you multiply by it. ${then}`
            : `Everything left of position ${i} multiplies to ${left}. Write ${left} into the answer. ${then}`,
          cells(nums, { label: "nums", index: true, pointers: { i }, tones: { ...tone(span(0, i - 1), "cool"), [i]: "lit" } }),
          cells(answer, { label: "answer", tones: { [i]: "lit" } }),
          text("running product, left side", left, "cool"),
        );
        left = next;
      }
      film.add(
        "Every answer now holds its left side only. Walk back from the right end with a second running product, this time of everything to the right.",
        cells(nums, { label: "nums", index: true }),
        cells(answer, { label: "answer", tones: tone(span(0, n - 1), "cool") }),
        text("running product, right side", 1, "cool"),
      );
      let right = 1;
      for (let i = n - 1; i >= 0; i--) {
        const finished = lefts[i] * right;
        answer[i] = finished;
        film.add(
          i === n - 1
            ? `Nothing sits right of the last position, so its right side is 1. Left side ${lefts[i]} x right side 1 = ${finished}.`
            : `Everything right of position ${i} multiplies to ${right}. Left side ${lefts[i]} x right side ${right} = ${finished}.`,
          cells(nums, { label: "nums", index: true, pointers: { i }, tones: { ...tone(span(i + 1, n - 1), "cool"), [i]: "lit" } }),
          cells(answer, { label: "answer", tones: { ...tone(span(0, i - 1), "cool"), ...tone(span(i, n - 1), "good") } }),
          text("running product, right side", right, "cool"),
        );
        right *= nums[i];
      }
      film.add(
        "Two passes and no division. Each answer is its left side times its right side. A zero in the list would flow into the running products like any other number.",
        cells(nums, { label: "nums", index: true }),
        cells(answer, { label: "answer", tones: tone(span(0, n - 1), "good") }),
      );
      return film.frames;
    },
  },

  {
    id: "merge-intervals",
    tier: 3,
    title: "Merge Intervals",
    blurb: "Fuse every overlapping range into one.",
    fn: "merge_intervals",
    starter: `def merge_intervals(intervals):
    # Return the merged intervals as a list of [start, end] pairs, sorted by start.
    pass
`,
    statement: `Each item in \`intervals\` is a pair \`[start, end]\` with \`start <= end\`. It covers every point from \`start\` to \`end\`, both ends included.

Merge every set of intervals that overlap into a single interval. Return the merged intervals as a list of \`[start, end]\` pairs, sorted by start.

- Two intervals overlap when they share at least one point. Touching counts: \`[1, 4]\` and \`[4, 5]\` share the point 4, so they merge into \`[1, 5]\`.
- \`[1, 2]\` and \`[3, 4]\` share no point, so they stay separate.
- An interval that sits completely inside another one disappears into it.
- The input is **not** sorted. Intervals can arrive in any order.
- An empty input returns an empty list.

Watch the clock on the long test. Checking every interval against every other one is too slow for 60,000 intervals.`,
    examples: [
      {
        call: "merge_intervals([[6, 8], [1, 3], [2, 5], [10, 12]])",
        result: "[[1, 5], [6, 8], [10, 12]]",
        why: "[1, 3] and [2, 5] overlap. The other two touch nothing.",
      },
      { call: "merge_intervals([[1, 4], [4, 5]])", result: "[[1, 5]]", why: "They share the point 4." },
      { call: "merge_intervals([[1, 10], [2, 3]])", result: "[[1, 10]]", why: "[2, 3] sits inside [1, 10]." },
    ],
    constraints: ["0 <= len(intervals) <= 60,000", "-1,000,000 <= start <= end <= 1,000,000", "Starts and ends are whole numbers."],
    tests: [
      { args: [[[6, 8], [1, 3], [2, 5], [10, 12]]], expected: [[1, 5], [6, 8], [10, 12]], label: "unsorted input with one overlap" },
      { args: [[[1, 4], [4, 5]]], expected: [[1, 5]], label: "touching intervals merge" },
      { args: [[]], expected: [], label: "an empty list" },
      { args: [[[3, 7]]], expected: [[3, 7]], label: "a single interval", hidden: true },
      { args: [[[2, 3], [1, 10], [4, 5]]], expected: [[1, 10]], label: "one interval swallows the others", hidden: true },
      { args: [[[3, 4], [1, 2]]], expected: [[1, 2], [3, 4]], label: "neighbours that do not touch, given out of order", hidden: true },
      { args: [[[5, 6], [1, 3], [3, 5], [2, 4]]], expected: [[1, 6]], label: "a chain where each one reaches the next", hidden: true },
      { args: [[[4, 4], [-5, -1], [-3, 2], [4, 4]]], expected: [[-5, 2], [4, 4]], label: "negatives, single points and a duplicate", hidden: true },
      {
        // 60,000 intervals in scrambled order. Interval k starts at 10k. Within each block of three
        // the first two reach 12 past their start and overlap the next one; the third reaches only 5
        // and stops short of the next block. So block g merges to [30g, 30g + 25], by construction.
        argsPy: "([[10 * k, 10 * k + (5 if k % 3 == 2 else 12)] for k in ((i * 7919) % 60000 for i in range(60000))],)",
        expectedPy: "[[30 * g, 30 * g + 25] for g in range(20000)]",
        label: "60,000 scrambled intervals",
        hidden: true,
      },
    ],
    parSeconds: 600,
    pattern: "sorting",
    hints: {
      nudge: "The order the intervals arrive in is what makes this hard. Look for an order in which an interval can only overlap the ones right next to it.",
      blueprint: [
        "Sort the intervals by start.",
        "Begin the answer with the first interval.",
        "Take each remaining interval in order and compare its start with the end of the last interval in the answer.",
        "If the start is less than or equal to that end, the two overlap or touch. Stretch the last answer interval so it ends at the larger of the two ends.",
        "Otherwise there is a gap. Add the interval to the answer as a new entry.",
        "Return the answer. It is already sorted by start.",
      ],
    },
    debrief: {
      summary:
        "Once the intervals are sorted by start, anything that overlaps the interval you are building has to come next, before any gap. So one pass that only ever looks at the last interval in the answer is enough. Taking the larger end when merging handles an interval that sits inside another.",
      time: "O(n log n), all of it from the sort",
      space: "O(n) for the answer",
      interviewTip:
        "Two details get checked every time: use less-than-or-equal so touching intervals merge, and take the larger of the two ends so a swallowed interval cannot shrink the result. Say both before you are asked.",
    },
    demo: () => {
      const film = new Film();
      const input: [number, number][] = [[6, 8], [1, 3], [10, 12], [2, 5], [12, 14]];
      // Work out which bars fuse together up front. The frames show the result, not the method.
      const order = input.map((_, i) => i).sort((a, b) => input[a][0] - input[b][0]);
      const groups: { members: number[]; range: [number, number] }[] = [];
      for (const i of order) {
        const [start, end] = input[i];
        const last = groups[groups.length - 1];
        if (last && start <= last.range[1]) {
          last.members.push(i);
          last.range[1] = Math.max(last.range[1], end);
        } else {
          groups.push({ members: [i], range: [start, end] });
        }
      }
      film.add(
        "Each bar is one interval on a number line, drawn in the order it was given. Wherever bars overlap or touch, they should fuse into a single bar.",
        intervals(input, { label: "intervals" }),
      );
      const done: number[] = [];
      const answer: [number, number][] = [];
      for (const group of groups) {
        answer.push(group.range);
        const bars = group.members.map((i) => input[i]);
        const names = listOf(bars.map(pair));
        const touching = bars.length === 2 && bars[1][0] === bars[0][1];
        film.add(
          bars.length === 1
            ? `${names} overlaps nothing, so it goes into the answer unchanged.`
            : touching
              ? `${names} share the single point ${bars[0][1]}. Touching counts, so they merge into ${pair(group.range)}.`
              : `${names} overlap, so they merge into ${pair(group.range)}: the smallest start and the largest end.`,
          intervals(input, { label: "intervals", tones: { ...tone(done, "dim"), ...tone(group.members, "lit") } }),
          intervals(answer, { label: "answer so far", tones: { [answer.length - 1]: "good" } }),
        );
        done.push(...group.members);
      }
      film.add(
        "Every bar is accounted for. The answer lists the merged intervals from left to right, sorted by where they start.",
        intervals(input, { label: "intervals", tones: tone(done, "dim") }),
        intervals(answer, { label: "answer", tones: tone(span(0, answer.length - 1), "good") }),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const input: [number, number][] = [[5, 8], [1, 6], [11, 13], [2, 4], [8, 9]];
      const sorted = [...input].sort((a, b) => a[0] - b[0]);
      film.add(
        "The intervals arrive in a jumble. Checking every one against every other one would work, but it is slow.",
        intervals(input, { label: "as given" }),
      );
      film.add(
        "Sort them by start instead. Now anything that overlaps an interval comes right after it, so one pass through them in order is enough.",
        intervals(sorted, { label: "sorted by start" }),
      );
      const merged: [number, number][] = [[...sorted[0]]];
      film.add(
        `${pair(sorted[0])} opens the answer. From here on, each new interval is compared with one thing only: the end of the last interval in the answer.`,
        intervals(sorted, { label: "sorted by start", tones: { 0: "lit" } }),
        intervals(merged, { label: "answer", tones: { 0: "cool" } }),
        text("end of the last answer interval", merged[0][1], "cool"),
      );
      for (let i = 1; i < sorted.length; i++) {
        const [start, end] = sorted[i];
        const last = merged[merged.length - 1];
        const lastEnd = last[1];
        const overlaps = start <= lastEnd;
        film.add(
          `Next is ${pair(sorted[i])}. Its start, ${start}, is ${start < lastEnd ? "less than" : start === lastEnd ? "equal to" : "greater than"} the last end, ${lastEnd}. ${
            overlaps ? "So it overlaps or touches the last answer interval." : "So there is a gap between them."
          }`,
          intervals(sorted, { label: "sorted by start", tones: { ...tone(span(0, i - 1), "dim"), [i]: "lit" } }),
          intervals(merged, { label: "answer", tones: { [merged.length - 1]: "cool" } }),
          text("end of the last answer interval", lastEnd, overlaps ? "cool" : "hot"),
        );
        if (overlaps) last[1] = Math.max(lastEnd, end);
        else merged.push([start, end]);
        const now = merged[merged.length - 1];
        film.add(
          !overlaps
            ? `Every later start is larger still, so nothing can reach back across the gap. ${pair(last)} is final, and ${pair(now)} opens a new answer interval.`
            : end > lastEnd
              ? `Merge them. The new end, ${end}, is larger than ${lastEnd}, so the last answer interval stretches to ${pair(now)}.`
              : `Merge them, but keep the larger end. ${pair(sorted[i])} stops at ${end}, inside the last answer interval. Taking its end would shrink the answer to ${pair([now[0], end])}.`,
          intervals(sorted, { label: "sorted by start", tones: { ...tone(span(0, i - 1), "dim"), [i]: "good" } }),
          intervals(merged, { label: "answer", tones: { [merged.length - 1]: "good" } }),
          text("end of the last answer interval", now[1], "good"),
        );
      }
      film.add(
        `All ${sorted.length} intervals are placed, and they became ${merged.length}. The answer is already in order by start, because that is the order it was built in.`,
        intervals(sorted, { label: "sorted by start", tones: tone(span(0, sorted.length - 1), "dim") }),
        intervals(merged, { label: "answer", tones: tone(span(0, merged.length - 1), "good") }),
      );
      return film.frames;
    },
  },

  {
    id: "top-k-frequent",
    tier: 3,
    title: "Top K Frequent",
    blurb: "Which k values show up the most?",
    fn: "top_k_frequent",
    starter: `def top_k_frequent(nums, k):
    # Return a list of the k values that appear most often in nums, in any order.
    pass
`,
    statement: `Return the \`k\` values that appear most often in \`nums\`.

Return them as a list, in any order. Each value goes in your answer once, however many times it appears in \`nums\`.

\`k\` is at least 1 and never more than the number of different values in \`nums\`. Every test is built so the answer is clear cut: there is never a tie for the last spot in the top \`k\`.

Watch the clock on the long test. Counting through the whole list again for each different value is too slow when there are tens of thousands of different values.`,
    examples: [
      {
        call: "top_k_frequent([2, 5, 3, 5, 8, 3, 5], 2)",
        result: "[5, 3]",
        why: "5 appears three times and 3 appears twice. [3, 5] is accepted too.",
      },
      { call: "top_k_frequent([2, 7, 7, 9, 2, 7], 1)", result: "[7]", why: "7 appears three times, more than anything else." },
    ],
    constraints: [
      "1 <= len(nums) <= 150,000",
      "1 <= k <= the number of different values in nums",
      "-1,000,000 <= nums[i] <= 1,000,000",
      "There is never a tie at the cut-off, so the top k is one clear set.",
    ],
    comparator: "unordered",
    tests: [
      { args: [[2, 5, 3, 5, 8, 3, 5], 2], expected: [5, 3], label: "the two most frequent" },
      { args: [[2, 7, 7, 9, 2, 7], 1], expected: [7], label: "k is 1" },
      { args: [[4], 1], expected: [4], label: "a single number" },
      { args: [[1, 2, 2, 3, 3, 3], 3], expected: [1, 2, 3], label: "k equals the number of different values", hidden: true },
      { args: [[-1, -1, -2, -2, -2, 4], 2], expected: [-2, -1], label: "negative numbers", hidden: true },
      { args: [[50, 1, 1, 50, 1, 9, 30], 2], expected: [1, 50], label: "most frequent is not the same as largest", hidden: true },
      { args: [[0, 0, 0, 5, 5, -3], 2], expected: [0, 5], label: "zero is a value like any other", hidden: true },
      { args: [[6, 6, 6, 6], 1], expected: [6], label: "one value repeated", hidden: true },
      {
        // 120,390 numbers in scrambled order with 80,020 different values. The values 0 to 79,999
        // appear once or twice each. The values -1 to -20 appear 10 to 29 times each, so they are
        // the top 20 by construction, well clear of the cut-off.
        argsPy:
          "(lambda b: ([b[(i * 7919) % len(b)] for i in range(len(b))], 20))([v for v in range(80000) for _ in range(1 + v % 2)] + [-j - 1 for j in range(20) for _ in range(10 + j)])",
        expectedPy: "[-j - 1 for j in range(20)]",
        label: "120,000 numbers with 80,000 different values",
        hidden: true,
      },
    ],
    parSeconds: 600,
    pattern: "heap",
    hints: {
      nudge: "Split it into two jobs. First find out how often each value appears. Then pick the k largest counts, which does not require putting every count in order.",
      blueprint: [
        "Count how many times each value appears, using a dictionary from value to count. One pass over the list does it.",
        "To pick the k largest counts, use a heap: a structure that always hands back its smallest item first. Python's heapq module provides one.",
        "Push each value onto the heap as a pair, count first and value second, so the heap orders the pairs by count.",
        "Whenever the heap holds more than k pairs, pop once. That removes the pair with the smallest count.",
        "When every value has been pushed, the heap holds exactly the k most frequent. Return their values.",
      ],
    },
    debrief: {
      summary:
        "Counting takes one pass with a dictionary. A heap capped at k items then holds the strongest k seen so far, with the weakest of them on top where it is cheap to throw out. You never sort the full set of counts, only keep a small pile in order.",
      time: "O(n + m log k) for m different values",
      space: "O(m + k)",
      interviewTip:
        "Start by saying that sorting every count works in O(m log m), then improve it with the size-k heap. If you are asked for better still, mention bucketing values by count, which is O(n) because no count can be larger than the list is long.",
    },
    demo: () => {
      const film = new Film();
      const nums = [2, 5, 3, 5, 8, 3, 5];
      const k = 2;
      film.add(
        `Some values show up more often than others. You want the k values that show up the most. Here k is ${k}.`,
        cells(nums, { label: "nums" }),
      );
      const where = new Map<number, number[]>();
      nums.forEach((v, i) => where.set(v, [...(where.get(v) ?? []), i]));
      for (const [v, at] of where) {
        film.add(
          `${at[0] === 0 ? "Take the different values one at a time and count each one. " : ""}${v} appears ${times(at.length)}.`,
          cells(nums, { label: "nums", tones: tone(at, "lit") }),
          text("value", v, "lit"),
          text("times it appears", at.length, "lit"),
        );
      }
      const top = [...where].sort((a, b) => b[1].length - a[1].length).slice(0, k);
      const tones: Record<number, Tone> = tone(span(0, nums.length - 1), "dim");
      for (const [, at] of top) for (const i of at) tones[i] = "good";
      const values = top.map(([v]) => v);
      film.add(
        `Ranked by how often they appear, the top ${k} are ${listOf(values)}. Return them in a list. Either order is accepted.`,
        cells(nums, { label: "nums", tones }),
        text("answer", `[${values.join(", ")}]`, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [9, 7, 4, 9, 6, 4, 9, 4];
      const k = 2;
      const counts = new Map<number, number>();
      film.add(
        `There are two jobs, and k is ${k}. The first job is a tally: one pass over the list, filling a table from each value to how many times it has appeared.`,
        cells(nums, { label: "nums" }),
      );
      nums.forEach((v, i) => {
        const c = (counts.get(v) ?? 0) + 1;
        counts.set(v, c);
        film.add(
          c === 1 ? `${v} is new. Start its count at 1.` : `${v} again. Its count goes up to ${c}.`,
          cells(nums, { label: "nums", pointers: { i }, tones: { ...tone(span(0, i - 1), "dim"), [i]: "lit" } }),
          dict([...counts], { label: "tally", tones: { [v]: "lit" } }),
        );
      });
      const spent = tone(span(0, nums.length - 1), "dim");
      film.add(
        `The tally is done. Second job: pick the top ${k} without sorting everything. Keep a small pile of at most ${k} values, arranged so the weakest is always the first to go. That pile is called a heap.`,
        cells(nums, { label: "nums", tones: spent }),
        dict([...counts], { label: "tally" }),
      );
      // [value, count] pairs, kept weakest first, the way a min-heap hands them back.
      const pile: [number, number][] = [];
      for (const [v, c] of counts) {
        pile.push([v, c]);
        pile.sort((a, b) => a[1] - b[1]);
        const over = pile.length > k;
        film.add(
          `Offer ${v}, which appeared ${times(c)}. It goes into the pile. ${
            over ? `That makes ${pile.length} in the pile, one more than k allows.` : `That makes ${pile.length} in the pile, and k allows ${k}.`
          }`,
          cells(nums, { label: "nums", tones: spent }),
          dict([...counts], { label: "tally", tones: { [v]: "lit" } }),
          dict(pile, { label: "pile, weakest first", tones: { [v]: "lit" } }),
        );
        if (over) {
          const [gone, goneCount] = pile.shift()!;
          const kept: Record<string, Tone> = {};
          for (const [value] of pile) kept[value] = "good";
          film.add(
            gone === v
              ? `Throw out the weakest. That is ${gone} itself, which appeared only ${times(goneCount)}, so it leaves straight away.`
              : `Throw out the weakest: ${gone}, which appeared only ${times(goneCount)}. ${v} has taken its place.`,
            cells(nums, { label: "nums", tones: spent }),
            dict([...counts], { label: "tally", tones: { [gone]: "hot" } }),
            dict(pile, { label: "pile, weakest first", tones: kept }),
          );
        }
      }
      const winners: Record<string, Tone> = {};
      for (const [value] of pile) winners[value] = "good";
      film.add(
        `Every value has had its turn. The ${k} left in the pile are the answer: ${listOf(pile.map(([value]) => value))}. The pile never held more than ${k + 1} values at once.`,
        cells(nums, { label: "nums", tones: spent }),
        dict([...counts], { label: "tally", tones: winners }),
        dict(pile, { label: "pile, weakest first", tones: winners }),
      );
      return film.frames;
    },
  },
];
