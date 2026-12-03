import type { Level } from "../types";
import { Film, bars, cells, chars, dict, text, tone, span } from "@/lib/viz";

/**
 * Tier 2: Bumpers. The classics every phone screen opens with.
 * Dictionaries and sets, one stack, one single-pass scan and one binary search.
 */

/** Pairs each letter of `a` with an unused matching letter of `b`, and reports what is left over. */
function pairLetters(a: string, b: string) {
  const usedB: number[] = [];
  const pairs: [number, number][] = [];
  const loneA: number[] = [];
  [...a].forEach((ch, i) => {
    const j = [...b].findIndex((other, k) => other === ch && !usedB.includes(k));
    if (j < 0) {
      loneA.push(i);
    } else {
      usedB.push(j);
      pairs.push([i, j]);
    }
  });
  const loneB = span(0, b.length - 1).filter((k) => !usedB.includes(k));
  return { pairs, loneA, loneB };
}

type BracketStep = {
  /** Position of the character being read. */
  i: number;
  /** push: an opener. match: a closer that fits the top. clash: wrong kind on top. stray: nothing open. */
  kind: "push" | "match" | "clash" | "stray";
  /** Position of the opener on top of the stack when a closer arrived, or -1. */
  top: number;
  /** Positions of the waiting openers before and after this character. */
  before: number[];
  after: number[];
};

/** Runs the bracket stack over `s` and records what happened at each character. */
function walkBrackets(s: string) {
  const openerFor: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: number[] = [];
  const steps: BracketStep[] = [];
  let failedAt = -1;
  for (let i = 0; i < s.length; i++) {
    const before = [...stack];
    if (!(s[i] in openerFor)) {
      stack.push(i);
      steps.push({ i, kind: "push", top: -1, before, after: [...stack] });
      continue;
    }
    const top = stack.length ? stack[stack.length - 1] : -1;
    if (top < 0 || s[top] !== openerFor[s[i]]) {
      steps.push({ i, kind: top < 0 ? "stray" : "clash", top, before, after: before });
      failedAt = i;
      break;
    }
    stack.pop();
    steps.push({ i, kind: "match", top, before, after: [...stack] });
  }
  return { steps, failedAt, left: [...stack] };
}

export const tier2: Level[] = [
  {
    id: "two-sum",
    tier: 2,
    title: "Two Sum",
    blurb: "Find the two numbers that add up to the target.",
    fn: "two_sum",
    starter: `def two_sum(nums, target):
    # Return the positions of the two numbers that add up to target, like [1, 3].
    pass
`,
    statement: `You get a list of whole numbers, \`nums\`, and a whole number, \`target\`. Two of the numbers in the list add up to \`target\`. Return the **positions** of those two numbers as a list of two indices.

- Positions count from zero.
- The two positions must be different. One item cannot be added to itself, but two equal values sitting at different positions can pair up.
- Every input has exactly one pair that works, so there is never a choice to make.
- The two positions can come back in either order. \`[1, 3]\` and \`[3, 1]\` are both accepted.

The lists get long. Checking every possible pair works on small inputs and runs out of time on the big ones.`,
    examples: [
      { call: "two_sum([8, 3, 11, 4, 2], 7)", result: "[1, 3]", why: "3 + 4 = 7, and they sit at positions 1 and 3." },
      { call: "two_sum([5, 1, 9], 10)", result: "[1, 2]", why: "5 + 5 would make 10, but there is only one 5." },
      { call: "two_sum([4, 4], 8)", result: "[0, 1]", why: "Equal values at two different positions." },
    ],
    constraints: [
      "2 <= len(nums) <= 100,000",
      "-1,000,000,000 <= nums[i] <= 1,000,000,000, and the same for target",
      "Exactly one pair of positions adds up to target.",
    ],
    tests: [
      { args: [[8, 3, 11, 4, 2], 7], expected: [1, 3], label: "a pair in the middle of the list" },
      { args: [[5, 1, 9], 10], expected: [1, 2], label: "one item cannot be used twice" },
      { args: [[4, 4], 8], expected: [0, 1], label: "two equal values" },
      { args: [[-7, 12, 7, 30], 0], expected: [0, 2], label: "a negative and a positive that cancel out", hidden: true },
      { args: [[-4, -9, -2, -6], -10], expected: [0, 3], label: "all negative, with a negative target", hidden: true },
      { args: [[0, 5, 3, 0], 0], expected: [0, 3], label: "two zeros", hidden: true },
      { args: [[1, 6, 9, 15, 22], 23], expected: [0, 4], label: "the first and last items", hidden: true },
      { args: [[5, 8, 5, 1], 9], expected: [1, 3], label: "a repeated value that is not in the answer", hidden: true },
      {
        // 99,999 different even numbers and one odd number at the end. The target is odd,
        // so the only pair is the odd number plus the one even number that completes it.
        argsPy: "(lambda evens: (evens + [7], evens[-3] + 7))([i * 7919 % 1000003 * 2 for i in range(99999)])",
        expected: [99996, 99999],
        label: "100,000 numbers, the pair is near the end",
        hidden: true,
      },
    ],
    comparator: "unordered",
    parSeconds: 300,
    pattern: "hashmap",
    hints: {
      nudge: "For each number you already know exactly which partner it needs: the target minus that number. The slow part is finding out whether that partner is in the list, so what could answer that without a search?",
      blueprint: [
        "Make an empty dictionary. It will map each number you have passed to the position where you saw it.",
        "Walk the list once, keeping track of the position as you go. enumerate() hands you both.",
        "For each number, work out the partner it needs: the target minus the number.",
        "If that partner is already in the dictionary, you are done. Return the partner's stored position and the current position.",
        "If it is not, store the current number with its position and move on.",
        "Check before you store. That order is what stops a number from being paired with itself.",
      ],
    },
    debrief: {
      summary:
        "A dictionary answers the question of whether a value has been seen, and where, in one step, however long the list is. So one walk with one question per number replaces checking every pair. Checking before storing keeps a number from pairing with itself and makes equal values like [4, 4] work.",
      time: "O(n)",
      space: "O(n)",
      interviewTip:
        "Say the slow version first: two nested loops, O(n squared). Then say you are trading memory for speed by remembering what you have seen in a dictionary. That trade-off sentence is what the interviewer is listening for.",
    },
    demo: () => {
      const film = new Film();
      const nums = [8, 3, 11, 4, 2];
      const target = 7;
      // Check every pair the plain way, so the picture shows real misses and the real hit.
      let hit: [number, number] = [0, 0];
      const misses: [number, number][] = [];
      for (let i = 0; i < nums.length; i++) {
        for (let j = i + 1; j < nums.length; j++) {
          if (nums[i] + nums[j] === target) hit = [i, j];
          else misses.push([i, j]);
        }
      }
      film.add(
        "You get a list of numbers and a target. Exactly two of the numbers add up to the target.",
        cells(nums, { label: "nums", index: true }),
        text("target", target),
      );
      for (const [i, j] of [misses[0], misses[misses.length - 1]]) {
        film.add(
          `${nums[i]} + ${nums[j]} is ${nums[i] + nums[j]}, not ${target}. This is not the pair.`,
          cells(nums, { label: "nums", index: true, tones: { [i]: "hot", [j]: "hot" } }),
          text("target", target),
        );
      }
      const [a, b] = hit;
      film.add(
        `${nums[a]} + ${nums[b]} is ${target}. This is the pair.`,
        cells(nums, { label: "nums", index: true, tones: { [a]: "good", [b]: "good" } }),
        text("target", target),
      );
      film.add(
        `The answer is where they sit, not the numbers themselves. Positions count from zero, so return [${a}, ${b}]. Either order is accepted.`,
        cells(nums, { label: "nums", index: true, tones: { [a]: "good", [b]: "good" } }),
        text("target", target),
        text("answer", `[${a}, ${b}]`, "good"),
      );
      const solo = [5, 1, 9];
      film.add(
        "One item cannot be used twice. 5 + 5 would make 10, but there is only one 5 in this list.",
        cells(solo, { label: "nums", index: true, tones: { 0: "hot" } }),
        text("target", 10),
      );
      film.add(
        "The real pair is 1 and 9, at positions 1 and 2.",
        cells(solo, { label: "nums", index: true, tones: { 1: "good", 2: "good" } }),
        text("target", 10),
        text("answer", "[1, 2]", "good"),
      );
      film.add(
        "Two equal values at different positions are two separate items, so they are allowed to pair up.",
        cells([4, 4], { label: "nums", index: true, tones: { 0: "good", 1: "good" } }),
        text("target", 8),
        text("answer", "[0, 1]", "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [8, 3, 11, 4, 2];
      const target = 7;
      const numsLabel = `nums (target ${target})`;
      const seenLabel = "seen so far: number and its position";
      const seen: [number, number][] = [];
      film.add(
        "Walk the list once. Keep a dictionary of every number you have passed, with the position where you saw it. The dictionary starts empty.",
        cells(nums, { label: numsLabel, index: true, pointers: {} }),
        text("partner needed", "nothing yet"),
        dict(seen, { label: seenLabel }),
      );
      for (let i = 0; i < nums.length; i++) {
        const need = target - nums[i];
        const found = seen.find(([value]) => value === need);
        film.add(
          `At ${nums[i]}. To reach ${target} it needs a partner of ${target} - ${nums[i]} = ${need}. Is ${need} in the dictionary?`,
          cells(nums, { label: numsLabel, index: true, pointers: { i }, tones: { ...tone(span(0, i - 1), "cool"), [i]: "lit" } }),
          text("partner needed", need, "lit"),
          dict(seen, { label: seenLabel }),
        );
        if (found) {
          film.add(
            `Yes. The dictionary says ${need} was seen at position ${found[1]}. That is the pair, found with one lookup instead of a scan back through the list.`,
            cells(nums, { label: numsLabel, index: true, pointers: { i }, tones: { [found[1]]: "good", [i]: "good" } }),
            text("partner needed", need, "good"),
            dict(seen, { label: seenLabel, tones: { [String(need)]: "good" } }),
          );
          film.add(
            `Return the stored position and the current one: [${found[1]}, ${i}]. Each number was checked before it was stored, so it could never be matched with itself.`,
            cells(nums, { label: numsLabel, index: true, pointers: { i }, tones: { [found[1]]: "good", [i]: "good" } }),
            text("partner needed", need, "good"),
            dict(seen, { label: seenLabel, tones: { [String(need)]: "good" } }),
            text("answer", `[${found[1]}, ${i}]`, "good"),
          );
          break;
        }
        seen.push([nums[i], i]);
        film.add(
          `No. So remember ${nums[i]} and its position, ${i}, in case a later number needs it as a partner.`,
          cells(nums, { label: numsLabel, index: true, pointers: { i }, tones: tone(span(0, i), "cool") }),
          text("partner needed", need, "dim"),
          dict(seen, { label: seenLabel, tones: { [String(nums[i])]: "cool" } }),
        );
      }
      return film.frames;
    },
  },

  {
    id: "valid-anagram",
    tier: 2,
    title: "Anagram Check",
    blurb: "Same letters, same counts, different order?",
    fn: "is_anagram",
    starter: `def is_anagram(a, b):
    # Return True if a and b use the same letters the same number of times.
    pass
`,
    statement: `Return \`True\` if the strings \`a\` and \`b\` are anagrams of each other, and \`False\` if they are not.

Two strings are anagrams when they use exactly the same letters, the same number of times each. Only the order may differ. \`"listen"\` and \`"silent"\` are anagrams. \`"aab"\` and \`"abb"\` are not: the letters are the same, but the counts are not.

- Every string is made of lowercase letters \`a\` to \`z\`, or is empty.
- Strings of different lengths are never anagrams.
- Two empty strings are anagrams of each other.`,
    examples: [
      { call: `is_anagram("listen", "silent")`, result: "True" },
      { call: `is_anagram("aab", "abb")`, result: "False", why: "Two a's on one side, only one on the other." },
      { call: `is_anagram("abc", "abcd")`, result: "False", why: "The extra d has nothing to match." },
    ],
    constraints: ["0 <= len(a), len(b) <= 150,000", "Lowercase letters a to z only.", "Return a real boolean, True or False."],
    tests: [
      { args: ["listen", "silent"], expected: true, label: "same letters in a new order" },
      { args: ["rat", "car"], expected: false, label: "one letter is different" },
      { args: ["aab", "abb"], expected: false, label: "same letters, different counts" },
      { args: ["", ""], expected: true, label: "two empty strings", hidden: true },
      { args: ["abc", "abcd"], expected: false, label: "different lengths", hidden: true },
      { args: ["ad", "bc"], expected: false, label: "same length, no letters in common", hidden: true },
      { args: ["triangle", "integral"], expected: true, label: "a longer pair of words", hidden: true },
      {
        argsPy: "('abcdefghijklmnopqrstuvwxyz' * 5000, ''.join(c * 5000 for c in 'abcdefghijklmnopqrstuvwxyz'))",
        expected: true,
        label: "130,000 letters, rearranged",
        hidden: true,
      },
      {
        argsPy: "('ab' * 60000, 'ab' * 59999 + 'aa')",
        expected: false,
        label: "long strings with one count off by one",
        hidden: true,
      },
    ],
    parSeconds: 240,
    pattern: "hashmap",
    hints: {
      nudge: "Order does not matter in an anagram, only how many of each letter there are. Find a way to describe a word with the order taken out, then compare the two descriptions.",
      blueprint: [
        "Compare the lengths first. If they differ, return False straight away.",
        "Make an empty dictionary to use as a tally: each letter, and how many times you have seen it.",
        "Walk the first string and add 1 to the tally for each letter.",
        "Walk the second string and take 1 away for each letter. If a letter is not in the tally, or its count is already 0, return False.",
        "If you reach the end, every letter was matched. Return True.",
      ],
    },
    debrief: {
      summary:
        "Two strings are anagrams exactly when their letter counts are equal, so the order never has to be looked at. Counting the first string up and the second string down lets one tally do the comparing. Because the lengths were checked first, getting through the second string without running out of any letter means every count ended at zero.",
      time: "O(n)",
      space: "O(1), because the tally never holds more than 26 letters",
      interviewTip:
        "Give the short answer first: sort both strings and compare them, which is O(n log n). Then offer the counting version as the O(n) improvement. Ask whether the input is only lowercase a to z, because that decides how big the tally can get.",
    },
    demo: () => {
      const film = new Film();
      const a = "listen";
      const b = "silent";
      film.add(
        "Two words. Are they built from exactly the same letters, only in a different order?",
        chars(a, { label: "a" }),
        chars(b, { label: "b" }),
      );
      const doneA: number[] = [];
      const doneB: number[] = [];
      for (const [i, j] of pairLetters(a, b).pairs) {
        film.add(
          `The "${a[i]}" in the first word pairs off with the "${b[j]}" in the second. Cross both off.`,
          chars(a, { label: "a", tones: { ...tone(doneA, "good"), [i]: "lit" } }),
          chars(b, { label: "b", tones: { ...tone(doneB, "good"), [j]: "lit" } }),
        );
        doneA.push(i);
        doneB.push(j);
      }
      film.add(
        "Every letter found a partner and nothing is left over on either side. They are anagrams.",
        chars(a, { label: "a", tones: tone(doneA, "good") }),
        chars(b, { label: "b", tones: tone(doneB, "good") }),
        text("answer", "True", "good"),
      );
      const misses: [string, string, string][] = [
        ["aab", "abb", `Same letters, different counts. The second "a" has no "a" left to pair with, and one "b" is left over. Not anagrams.`],
        ["abc", "abcd", `Different lengths can never be anagrams. The extra "d" has nothing to pair with.`],
      ];
      for (const [first, second, why] of misses) {
        const { pairs, loneA, loneB } = pairLetters(first, second);
        film.add(
          why,
          chars(first, { label: "a", tones: { ...tone(pairs.map(([i]) => i), "good"), ...tone(loneA, "hot") } }),
          chars(second, { label: "b", tones: { ...tone(pairs.map(([, j]) => j), "good"), ...tone(loneB, "hot") } }),
          text("answer", "False", "hot"),
        );
      }
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const a = "state";
      const b = "taste";
      const tally = new Map<string, number>();
      const entries = (): [string, number][] => [...tally.entries()];
      film.add(
        "Both words have 5 letters, so they could be anagrams. Different lengths would mean False straight away. Next, count the letters of the first word into a tally.",
        chars(a, { label: "a", pointers: {} }),
        chars(b, { label: "b", pointers: {} }),
        dict(entries(), { label: "tally: letter and how many" }),
      );
      [...a].forEach((ch, i) => {
        const count = (tally.get(ch) ?? 0) + 1;
        tally.set(ch, count);
        film.add(
          count === 1 ? `"${ch}" is new. Start its count at 1.` : `Another "${ch}". Its count goes up to ${count}.`,
          chars(a, { label: "a", pointers: { i }, tones: { ...tone(span(0, i - 1), "dim"), [i]: "lit" } }),
          chars(b, { label: "b", pointers: {} }),
          dict(entries(), { label: "tally: letter and how many", tones: { [ch]: "lit" } }),
        );
      });
      const allA = tone(span(0, a.length - 1), "dim");
      film.add(
        "The tally now describes the first word with the order taken out. Walk the second word and use up one count for each letter.",
        chars(a, { label: "a", pointers: {}, tones: allA }),
        chars(b, { label: "b", pointers: {} }),
        dict(entries(), { label: "tally: letter and how many" }),
      );
      [...b].forEach((ch, i) => {
        const left = (tally.get(ch) ?? 0) - 1;
        tally.set(ch, left);
        film.add(
          `"${ch}" has ${left + 1} in the tally, so it has a match. Use one up, leaving ${left}.`,
          chars(a, { label: "a", pointers: {}, tones: allA }),
          chars(b, { label: "b", pointers: { i }, tones: { ...tone(span(0, i - 1), "good"), [i]: "lit" } }),
          dict(entries(), { label: "tally: letter and how many", tones: { [ch]: left === 0 ? "good" : "lit" } }),
        );
      });
      film.add(
        "Every letter of the second word found a count to use up, and every count is back at 0. Same letters, same counts: True.",
        chars(a, { label: "a", pointers: {}, tones: tone(span(0, a.length - 1), "good") }),
        chars(b, { label: "b", pointers: {}, tones: tone(span(0, b.length - 1), "good") }),
        dict(entries(), { label: "tally: letter and how many" }),
        text("answer", "True", "good"),
      );
      // The same two walks on a pair that fails, stopped where the tally runs out.
      const c = "aab";
      const d = "abb";
      const short = new Map<string, number>();
      for (const ch of c) short.set(ch, (short.get(ch) ?? 0) + 1);
      let stuck = 0;
      while (stuck < d.length && (short.get(d[stuck]) ?? 0) > 0) {
        short.set(d[stuck], short.get(d[stuck])! - 1);
        stuck++;
      }
      film.add(
        `Now "${c}" against "${d}". The tally starts with one "b". The second "b" finds that count already at 0, so there is nothing left to match it. Return False right there.`,
        chars(c, { label: "a", pointers: {}, tones: tone(span(0, c.length - 1), "dim") }),
        chars(d, { label: "b", pointers: { i: stuck }, tones: { ...tone(span(0, stuck - 1), "good"), [stuck]: "hot" } }),
        dict([...short.entries()], { label: "tally: letter and how many", tones: { [d[stuck]]: "hot" } }),
        text("answer", "False", "hot"),
      );
      return film.frames;
    },
  },

  {
    id: "contains-duplicate",
    tier: 2,
    title: "Spot the Duplicate",
    blurb: "Does any value show up more than once?",
    fn: "has_duplicate",
    starter: `def has_duplicate(nums):
    # Return True if any value appears more than once in nums, otherwise False.
    pass
`,
    statement: `Return \`True\` if any value appears more than once in the list \`nums\`. Return \`False\` if every value is different.

- One repeat anywhere in the list is enough. The two copies do not have to be next to each other.
- An empty list and a list with one item have nothing to repeat, so the answer is \`False\`.

The lists get long. Comparing every item with every other item works on small inputs and runs out of time on the big ones.`,
    examples: [
      { call: "has_duplicate([4, 9, 2, 9])", result: "True", why: "9 appears twice." },
      { call: "has_duplicate([4, 9, 2, 7])", result: "False", why: "Every value is different." },
      { call: "has_duplicate([])", result: "False" },
    ],
    constraints: ["0 <= len(nums) <= 100,000", "-1,000,000,000 <= nums[i] <= 1,000,000,000", "Return a real boolean, True or False."],
    tests: [
      { args: [[4, 9, 2, 9]], expected: true, label: "one value appears twice" },
      { args: [[4, 9, 2, 7]], expected: false, label: "every value is different" },
      { args: [[]], expected: false, label: "the empty list" },
      { args: [[7]], expected: false, label: "a single item", hidden: true },
      { args: [[-3, 5, 3, -5]], expected: false, label: "a negative is not the same as its positive", hidden: true },
      { args: [[-1, -8, 0, -1]], expected: true, label: "a repeated negative", hidden: true },
      { args: [[6, 6, 6, 6]], expected: true, label: "every item is the same", hidden: true },
      {
        argsPy: "([i * 7919 % 1000003 - 500000 for i in range(100000)],)",
        expected: false,
        label: "100,000 different numbers",
        hidden: true,
      },
      {
        argsPy: "(lambda xs: (xs + [xs[77777]],))([i * 7919 % 1000003 - 500000 for i in range(99999)])",
        expected: true,
        label: "100,000 numbers, the only repeat is the last item",
        hidden: true,
      },
    ],
    parSeconds: 240,
    pattern: "hashmap",
    hints: {
      nudge: "As you walk the list, the only question that matters is: have I met this value before? Pick a container that can answer that without searching through everything it holds.",
      blueprint: [
        "Make an empty set. It will hold every value you have already passed.",
        "Walk the list once, one value at a time.",
        "Before adding a value, ask whether it is already in the set. If it is, you have found a repeat. Return True right away.",
        "Otherwise add the value to the set and keep going.",
        "If the loop finishes, nothing repeated. Return False.",
        "Use a set for the remembered values, not a list. Asking a list means scanning it item by item, which is the slow every-pair approach in disguise.",
      ],
    },
    debrief: {
      summary:
        "A set finds a value by its hash, so asking whether something is in it costs the same for ten values or a hundred thousand. One walk with one question per item replaces billions of pair comparisons. Comparing the length of the list with the length of a set made from it gives the same answer in one line, without the early exit.",
      time: "O(n)",
      space: "O(n)",
      interviewTip:
        "Offer both trade-offs. A set is O(n) time and O(n) extra memory. Sorting first and comparing neighbours is O(n log n) time and needs no extra structure. Naming the trade-off matters more than the code.",
    },
    demo: () => {
      const film = new Film();
      const nums = [4, 9, 2, 9, 7];
      // Find the repeated value the plain way: look for a later copy of each item.
      let first = -1;
      let second = -1;
      for (let i = 0; i < nums.length && first < 0; i++) {
        const j = nums.indexOf(nums[i], i + 1);
        if (j >= 0) [first, second] = [i, j];
      }
      film.add("A list of numbers. The question is a yes or a no: does any value appear more than once?", cells(nums, { label: "nums" }));
      film.add(
        `${nums[first]} is in the list twice. The copies do not need to be side by side, and one repeat is enough. The answer is True.`,
        cells(nums, { label: "nums", tones: { [first]: "good", [second]: "good" } }),
        text("answer", "True", "good"),
      );
      const unique = nums.filter((_, i) => i !== second);
      film.add(
        "Take one of the copies away and every value is different. Nothing repeats, so the answer is False.",
        cells(unique, { label: "nums" }),
        text("answer", "False"),
      );
      film.add(
        "A list with one item, or no items at all, has nothing to repeat. The answer is False.",
        cells([nums[0]], { label: "nums" }),
        text("answer", "False"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [4, 9, 2, 9, 7];
      const seen: number[] = [];
      film.add(
        "Walk the list once and keep a set: a collection of the values you have already passed. The set starts empty.",
        cells(nums, { label: "nums", pointers: {} }),
        cells(seen, { label: "seen so far" }),
      );
      for (let i = 0; i < nums.length; i++) {
        const at = seen.indexOf(nums[i]);
        film.add(
          `Next value: ${nums[i]}. Is it already in the set?`,
          cells(nums, { label: "nums", pointers: { i }, tones: { ...tone(span(0, i - 1), "cool"), [i]: "lit" } }),
          cells(seen, { label: "seen so far" }),
        );
        if (at >= 0) {
          film.add(
            `Yes. ${nums[i]} is in the set, so this is its second appearance. Return True right away. The rest of the list never needs a look.`,
            cells(nums, { label: "nums", pointers: { i }, tones: { [nums.indexOf(nums[i])]: "good", [i]: "good" } }),
            cells(seen, { label: "seen so far", tones: { [at]: "good" } }),
            text("answer", "True", "good"),
          );
          break;
        }
        seen.push(nums[i]);
        film.add(
          `No. Add ${nums[i]} to the set and move on.`,
          cells(nums, { label: "nums", pointers: { i }, tones: tone(span(0, i), "cool") }),
          cells(seen, { label: "seen so far", tones: { [seen.length - 1]: "cool" } }),
        );
      }
      film.add(
        "A set can jump straight to a value, so each question takes one step however many values it holds. A plain list would have to be searched item by item every time.",
        cells(nums, { label: "nums", pointers: {} }),
        cells(seen, { label: "seen so far", tones: tone(span(0, seen.length - 1), "cool") }),
        text("answer", "True", "good"),
      );
      const unique = [...new Set(nums)];
      film.add(
        "If the walk reaches the end without a hit, every value went into the set exactly once. Nothing repeated, so return False.",
        cells(unique, { label: "nums", pointers: {}, tones: tone(span(0, unique.length - 1), "cool") }),
        cells(unique, { label: "seen so far", tones: tone(span(0, unique.length - 1), "cool") }),
        text("answer", "False"),
      );
      return film.frames;
    },
  },

  {
    id: "valid-parentheses",
    tier: 2,
    title: "Balanced Brackets",
    blurb: "Does every bracket close in the right order?",
    fn: "is_balanced",
    starter: `def is_balanced(s):
    # Return True if every bracket in s is closed by the right kind, in the right order.
    pass
`,
    statement: `The string \`s\` contains only bracket characters: \`(\`, \`)\`, \`[\`, \`]\`, \`{\` and \`}\`. Return \`True\` if the brackets are balanced and \`False\` if they are not.

Balanced means all three of these hold:

- Every opening bracket is closed by a bracket of the **same kind**: \`(\` with \`)\`, \`[\` with \`]\`, \`{\` with \`}\`.
- Brackets close in the right order. The most recently opened bracket must be the first to close, so \`"([])"\` is balanced and \`"([)]"\` is not.
- Nothing is left over: no closer without an opener before it, and no opener that never closes.

An empty string is balanced.

The strings get long and the nesting gets deep. Expect hundreds of thousands of brackets.`,
    examples: [
      { call: `is_balanced("([]{})")`, result: "True" },
      { call: `is_balanced("(]")`, result: "False", why: "A ( cannot be closed by a ]." },
      { call: `is_balanced("([)]")`, result: "False", why: "The [ is still open when the ) arrives." },
    ],
    constraints: ["0 <= len(s) <= 300,000", "s contains only the six characters ( ) [ ] { }", "Return a real boolean, True or False."],
    tests: [
      { args: ["()[]{}"], expected: true, label: "three pairs side by side" },
      { args: ["([{}])"], expected: true, label: "three kinds, nested" },
      { args: ["(]"], expected: false, label: "closed by the wrong kind" },
      { args: ["([)]"], expected: false, label: "right counts, wrong order" },
      { args: [""], expected: true, label: "the empty string", hidden: true },
      { args: [")"], expected: false, label: "a lone closer", hidden: true },
      { args: ["("], expected: false, label: "a lone opener", hidden: true },
      {
        argsPy: "('(' * 50000 + '[' * 50000 + '{' * 50000 + '}' * 50000 + ']' * 50000 + ')' * 50000,)",
        expected: true,
        label: "nested 150,000 brackets deep",
        hidden: true,
      },
      {
        argsPy: "('[' * 40000 + '()' * 3 + ']' * 39999 + '}',)",
        expected: false,
        label: "deep nesting with the wrong final closer",
        hidden: true,
      },
    ],
    parSeconds: 420,
    pattern: "stack",
    hints: {
      nudge: "When a closer arrives, only one opener matters: the most recent one that is still open. Think about which kind of container hands you back the newest thing you put in.",
      blueprint: [
        "Keep a list to use as a stack. It holds the openers that are still waiting to be closed, with the newest at the end.",
        "Make a small dictionary that maps each closer to the opener it needs: ) to (, ] to [, } to {.",
        "Walk the string one character at a time. If the character is an opener, add it to the end of the stack.",
        "If it is a closer, the last item on the stack must be its matching opener. If the stack is empty, or the last item is a different kind, return False.",
        "If it matches, remove that last item and carry on.",
        "At the end, return True only if the stack is empty. Anything still on it is an opener that never closed.",
      ],
    },
    debrief: {
      summary:
        "Brackets close in the reverse of the order they opened, and a stack hands things back in exactly that order: last in, first out. Each character is added once and removed at most once, so the whole check is a single pass. Deleting matched pairs like () from the string over and over also gets the right answer, but it rescans the string once per layer of nesting and is far too slow on deep input.",
      time: "O(n)",
      space: "O(n)",
      interviewTip:
        "Name the three ways to fail before you code: the wrong kind of closer, a closer with nothing open, and openers left over at the end. Then point at the line that handles each one. The last two are the ones people forget.",
    },
    demo: () => {
      const film = new Film();
      const s = "([]{})";
      film.add(
        "A string of brackets. Every opener needs a closer of the same kind, and pairs are not allowed to cross each other.",
        chars(s, { label: "s" }),
      );
      const paired: number[] = [];
      for (const step of walkBrackets(s).steps) {
        if (step.kind !== "match") continue;
        film.add(
          paired.length === 0 || step.before.length > 1
            ? `This "${s[step.top]}" is closed by this "${s[step.i]}". Same kind, with nothing left open between them.`
            : `The outer "${s[step.top]}" is closed by the final "${s[step.i]}". Everything between them is already paired up.`,
          chars(s, { label: "s", tones: { ...tone(paired, "good"), [step.top]: "lit", [step.i]: "lit" } }),
        );
        paired.push(step.top, step.i);
      }
      film.add("Every bracket has a partner of the right kind. The string is balanced.", chars(s, { label: "s", tones: tone(paired, "good") }), text("answer", "True", "good"));
      const wrongKind = walkBrackets("(]");
      film.add(
        `Here the opener is "(" but the closer is "]". The kinds do not match, so the string is not balanced.`,
        chars("(]", { label: "s", tones: { [wrongKind.steps[wrongKind.steps.length - 1].top]: "hot", [wrongKind.failedAt]: "hot" } }),
        text("answer", "False", "hot"),
      );
      const crossed = walkBrackets("([)]");
      film.add(
        `The counts are right here, but the order is not. The "[" is still open when the ")" arrives. The newest opener has to close first.`,
        chars("([)]", { label: "s", tones: { [crossed.steps[crossed.steps.length - 1].top]: "hot", [crossed.failedAt]: "hot" } }),
        text("answer", "False", "hot"),
      );
      const leftover = walkBrackets("(()");
      film.add(
        "Leftovers fail too. This first opener never gets a closer. A closer with no opener before it fails the same way.",
        chars("(()", { label: "s", tones: { ...tone(span(0, 2), "good"), ...tone(leftover.left, "hot") } }),
        text("answer", "False", "hot"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const s = "([]{})";
      const stackLabel = "stack of open brackets (newest on the right)";
      const letters = (positions: number[], from: string) => positions.map((p) => from[p]);
      film.add(
        "Keep a stack of the openers that are still waiting for a closer. New openers go on the end. Only the newest one is allowed to close next.",
        chars(s, { label: "s", pointers: {} }),
        cells([], { label: stackLabel }),
      );
      const closed: number[] = [];
      for (const step of walkBrackets(s).steps) {
        const i = step.i;
        if (step.kind === "push") {
          film.add(
            `"${s[i]}" is an opener. Put it on the stack, where it waits for its closer.`,
            chars(s, { label: "s", pointers: { i }, tones: { ...tone(closed, "good"), ...tone(step.before, "cool"), [i]: "lit" } }),
            cells(letters(step.after, s), { label: stackLabel, tones: { [step.after.length - 1]: "lit" } }),
          );
          continue;
        }
        film.add(
          `"${s[i]}" is a closer. Look at the newest opener on the stack: "${s[step.top]}". That is its partner, so they match.`,
          chars(s, { label: "s", pointers: { i }, tones: { ...tone(closed, "good"), ...tone(step.before, "cool"), [step.top]: "lit", [i]: "lit" } }),
          cells(letters(step.before, s), { label: stackLabel, tones: { [step.before.length - 1]: "good" } }),
        );
        closed.push(step.top, i);
        const next = step.after[step.after.length - 1];
        film.add(
          step.after.length > 0
            ? `Take the matched opener off the stack. Now "${s[next]}" is the newest one waiting.`
            : "Take the matched opener off the stack. The stack is empty: nothing is waiting.",
          chars(s, { label: "s", pointers: { i }, tones: { ...tone(closed, "good"), ...tone(step.after, "cool") } }),
          cells(letters(step.after, s), { label: stackLabel }),
        );
      }
      film.add(
        "The string is finished and the stack is empty. Every opener was closed by the right kind, in the right order: True.",
        chars(s, { label: "s", pointers: {}, tones: tone(closed, "good") }),
        cells([], { label: stackLabel }),
        text("answer", "True", "good"),
      );
      // Three short strings, one for each way the walk can fail.
      const failures: [string, string][] = [
        ["([)]", `In "([)]" the ")" arrives while "[" is the newest opener. It is the wrong kind, so the answer is False on the spot.`],
        ["())", "A closer that arrives when the stack is empty has nothing to match. False. Check for an empty stack before you look at its newest item."],
        ["(()", "If the string ends and the stack still holds an opener, that opener never closed. False."],
      ];
      for (const [bad, why] of failures) {
        const walk = walkBrackets(bad);
        const last = walk.steps[walk.steps.length - 1];
        const stopped = walk.failedAt >= 0;
        const waiting = stopped ? last.before : walk.left;
        const matched = walk.steps.filter((st) => st.kind === "match").flatMap((st) => [st.top, st.i]);
        film.add(
          why,
          chars(bad, {
            label: "s",
            pointers: stopped ? { i: walk.failedAt } : {},
            tones: {
              ...tone(matched, "good"),
              ...tone(waiting, stopped ? "cool" : "hot"),
              ...(stopped ? { [walk.failedAt]: "hot" as const } : {}),
              ...(stopped && last.top >= 0 ? { [last.top]: "hot" as const } : {}),
            },
          }),
          cells(letters(waiting, bad), { label: stackLabel, tones: waiting.length ? { [waiting.length - 1]: "hot" } : {} }),
          text("answer", "False", "hot"),
        );
      }
      return film.frames;
    },
  },

  {
    id: "best-time-to-trade",
    tier: 2,
    title: "Buy Low, Sell High",
    blurb: "One buy, one later sale. What is the best profit?",
    fn: "max_profit",
    starter: `def max_profit(prices):
    # Return the best profit from one buy and one later sale, or 0 if none makes money.
    pass
`,
    statement: `\`prices[i]\` is the price of one share on day \`i\`. You may buy one share on one day and sell it on a **later** day. Return the largest profit you can make, as a whole number.

- Profit is the selling price minus the buying price.
- The buy has to come first. Selling on the same day, or on an earlier day, is not allowed.
- You make at most one purchase and one sale.
- If no trade makes money, do not trade and return \`0\`. The answer is never negative.

The lists get long. Trying every pair of days works on small inputs and runs out of time on the big ones.`,
    examples: [
      { call: "max_profit([4, 9, 2, 6, 5])", result: "5", why: "Buy at 4, sell at 9." },
      { call: "max_profit([2, 10, 1, 3])", result: "8", why: "The lowest price, 1, comes too late to be sold at 10." },
      { call: "max_profit([9, 7, 4, 2])", result: "0", why: "Prices only fall, so the best move is no trade." },
    ],
    constraints: ["1 <= len(prices) <= 100,000", "1 <= prices[i] <= 1,000,000"],
    tests: [
      { args: [[4, 9, 2, 6, 5]], expected: 5, label: "buy low, sell high later" },
      { args: [[9, 7, 4, 2]], expected: 0, label: "prices only fall" },
      { args: [[2, 10, 1, 3]], expected: 8, label: "the lowest price comes after the highest" },
      { args: [[6]], expected: 0, label: "a single day", hidden: true },
      { args: [[3, 3, 3]], expected: 0, label: "the price never changes", hidden: true },
      { args: [[1, 2]], expected: 1, label: "two days, rising", hidden: true },
      { args: [[1, 2, 3, 4, 5]], expected: 4, label: "prices only rise", hidden: true },
      { args: [[8, 10, 1, 6, 9, 2]], expected: 8, label: "the best trade starts after an early peak", hidden: true },
      {
        // Prices drift down by 1 a day with up to 4,999 of scrambled noise on top, so the
        // highest price is early, the lowest is late, and the best trade is a short hop.
        argsPy: "([100000 - i + i * 7919 % 5000 for i in range(100000)],)",
        expected: 4814,
        label: "100,000 days",
        hidden: true,
      },
    ],
    parSeconds: 360,
    pattern: "greedy",
    hints: {
      nudge: "If you sell on one particular day, the best day to have bought is the cheapest day before it. So as you walk forward, there is only one number from the past worth remembering.",
      blueprint: [
        "Keep two numbers: the lowest price seen so far, and the best profit found so far. Start the lowest at the first price and the best profit at 0.",
        "Walk through the prices in order, one day at a time.",
        "On each day, pretend you sell today. The profit would be today's price minus the lowest price so far.",
        "If that profit beats the best so far, keep it.",
        "If today's price is lower than the lowest so far, it becomes the new lowest. It can only help the days still to come.",
        "Return the best profit after the last day. Because it started at 0, falling prices and a single day both come out as 0.",
      ],
    },
    debrief: {
      summary:
        "For any selling day, the best buying day is the cheapest day before it. Carrying that one number forward lets every day be tried as a selling day with a single subtraction. The trap is taking the highest price minus the lowest price, which ignores the rule that the buy has to come first.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "State the slow version first, every pair of days, then say what it wastes: for a fixed selling day, only the lowest earlier price matters. Interviewers often follow up by allowing many trades, so say you know that variant exists.",
    },
    demo: () => {
      const film = new Film();
      const prices = [4, 9, 2, 6, 5];
      // Try every legal pair of days, the slow and plain way, to find the best trade to show.
      let buy = 0;
      let sell = 0;
      for (let i = 0; i < prices.length; i++) {
        for (let j = i + 1; j < prices.length; j++) {
          if (prices[j] - prices[i] > prices[sell] - prices[buy]) [buy, sell] = [i, j];
        }
      }
      const best = prices[sell] - prices[buy];
      const low = prices.indexOf(Math.min(...prices));
      const high = prices.indexOf(Math.max(...prices));
      let after = low + 1; // the best selling day that comes after the cheapest day
      for (let j = low + 1; j < prices.length; j++) if (prices[j] > prices[after]) after = j;
      film.add(
        "Each bar is the price on one day, in order from left to right. You buy on one day and sell on a later day.",
        bars(prices, { label: "prices", pointers: {} }),
      );
      film.add(
        `Buy at ${prices[buy]} and sell later at ${prices[sell]}. The profit is ${prices[sell]} - ${prices[buy]} = ${best}.`,
        bars(prices, { label: "prices", pointers: { buy, sell }, tones: { [buy]: "cool", [sell]: "good" } }),
        text("profit", best),
      );
      film.add(
        `The cheapest day is the ${prices[low]}, but it comes after the ${prices[high]}. The best sale still ahead of it is ${prices[after]}, a profit of only ${prices[after] - prices[low]}.`,
        bars(prices, { label: "prices", pointers: { buy: low, sell: after }, tones: { ...tone(span(0, low - 1), "dim"), [low]: "cool", [after]: "good" } }),
        text("profit", prices[after] - prices[low]),
      );
      film.add(
        `You cannot sell before you buy. Buying at ${prices[low]} and selling at the earlier ${prices[high]} is not a legal trade.`,
        bars(prices, { label: "prices", pointers: { buy: low, sell: high }, tones: { [low]: "hot", [high]: "hot" } }),
        text("profit", "not allowed", "hot"),
      );
      film.add(
        `No legal pair of days beats ${best}, so the answer is ${best}.`,
        bars(prices, { label: "prices", pointers: { buy, sell }, tones: { [buy]: "cool", [sell]: "good" } }),
        text("answer", best, "good"),
      );
      film.add(
        "When prices only fall, every trade loses money. The best move is not to trade at all, so the answer is 0.",
        bars([9, 7, 4, 2], { label: "prices", pointers: {} }),
        text("answer", 0, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const prices = [6, 3, 7, 4, 1, 4];
      let low = 0; // position of the lowest price so far
      let best = 0;
      let bought = 0;
      let sold = 0;
      film.add(
        "Walk the days once, left to right, carrying two numbers: the lowest price so far and the best profit so far. On the first day there is nothing to sell yet.",
        bars(prices, { label: "prices", pointers: { low }, tones: { [low]: "cool" } }),
        text("lowest so far", prices[low], "cool"),
        text("profit if sold today", "nothing to sell yet"),
        text("best profit", best),
      );
      for (let i = 1; i < prices.length; i++) {
        const gain = prices[i] - prices[low];
        const better = gain > best;
        if (better) [best, bought, sold] = [gain, low, i];
        film.add(
          better
            ? `Sell today at ${prices[i]}, having bought at the lowest so far, ${prices[low]}. That is a profit of ${gain}, which beats the best so far. The best profit is now ${gain}.`
            : gain > 0
              ? `Sell today at ${prices[i]}, having bought at the lowest so far, ${prices[low]}. That is a profit of ${gain}, which does not beat ${best}. Nothing changes.`
              : `Sell today at ${prices[i]}, having bought at the lowest so far, ${prices[low]}. That would lose money, so the best profit stays at ${best}.`,
          bars(prices, { label: "prices", pointers: { low, today: i }, tones: { ...tone(span(0, i - 1), "dim"), [low]: "cool", [i]: better ? "good" : "lit" } }),
          text("lowest so far", prices[low], "cool"),
          text("profit if sold today", gain, better ? "good" : gain > 0 ? undefined : "hot"),
          text("best profit", best, better ? "good" : undefined),
        );
        if (prices[i] < prices[low]) {
          low = i;
          film.add(
            `${prices[i]} is also the lowest price so far. From here on it is the cheapest day to have bought, for every day still to come.`,
            bars(prices, { label: "prices", pointers: { low, today: i }, tones: { ...tone(span(0, i - 1), "dim"), [i]: "cool" } }),
            text("lowest so far", prices[low], "cool"),
            text("profit if sold today", gain, "hot"),
            text("best profit", best),
          );
        }
      }
      film.add(
        `Every day was tried as a selling day, with one subtraction each. The answer is ${best}: buy at ${prices[bought]}, sell at ${prices[sold]}.`,
        bars(prices, { label: "prices", pointers: { buy: bought, sell: sold }, tones: { [bought]: "cool", [sold]: "good" } }),
        text("lowest so far", prices[low], "cool"),
        text("profit if sold today", prices[prices.length - 1] - prices[low]),
        text("best profit", best, "good"),
      );
      const high = prices.indexOf(Math.max(...prices));
      film.add(
        `The trap: the highest price is ${prices[high]} and the lowest is ${prices[low]}, but the ${prices[low]} comes later. Highest minus lowest claims ${prices[high] - prices[low]}, which would mean selling before buying.`,
        bars(prices, { label: "prices", pointers: {}, tones: { [high]: "hot", [low]: "hot" } }),
        text("lowest so far", prices[low], "cool"),
        text("highest minus lowest", prices[high] - prices[low], "hot"),
        text("best profit", best, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "binary-search",
    tier: 2,
    title: "Binary Search",
    blurb: "Find a value in a sorted list by halving the range.",
    fn: "binary_search",
    starter: `def binary_search(nums, target):
    # Return the position of target in the sorted list nums, or -1 if it is not there.
    pass
`,
    statement: `\`nums\` is a list of whole numbers sorted from smallest to largest, with no repeats. Return the position of \`target\` in the list, or \`-1\` if it is not there.

Positions count from zero. An empty list contains nothing, so the answer for it is \`-1\`.

Scanning from the left one item at a time would find the target, but that is not the skill being practiced here. Because the list is sorted, one look at the middle item tells you which half the target has to be in. Throw the other half away and repeat on what is left.

Aim for a solution where **every look cuts the remaining range in half**. Done that way, a list of a million items needs only about 20 looks.`,
    examples: [
      { call: "binary_search([2, 5, 8, 12, 16, 23, 38], 23)", result: "5" },
      { call: "binary_search([2, 5, 8, 12, 16, 23, 38], 10)", result: "-1", why: "10 would sit between 8 and 12, but it is not in the list." },
      { call: "binary_search([], 4)", result: "-1" },
    ],
    constraints: [
      "0 <= len(nums) <= 300,000",
      "nums is sorted in increasing order and has no repeated values.",
      "-1,000,000,000 <= nums[i] <= 1,000,000,000, and the same for target",
    ],
    tests: [
      { args: [[2, 5, 8, 12, 16, 23, 38], 23], expected: 5, label: "the target is in the list" },
      { args: [[2, 5, 8, 12, 16, 23, 38], 10], expected: -1, label: "the target falls in a gap" },
      { args: [[-9, -4, 0, 3, 8, 15], -9], expected: 0, label: "the target is the first item" },
      { args: [[-9, -4, 0, 3, 8, 15], 15], expected: 5, label: "the target is the last item", hidden: true },
      { args: [[10, 20, 30, 40], 5], expected: -1, label: "smaller than everything", hidden: true },
      { args: [[10, 20, 30, 40], 45], expected: -1, label: "larger than everything", hidden: true },
      { args: [[7], 7], expected: 0, label: "a single item that matches", hidden: true },
      { args: [[], 3], expected: -1, label: "the empty list", hidden: true },
      {
        // Every third number from -450,000 up, so the target's position is known by arithmetic.
        argsPy: "(list(range(-450000, 450000, 3)), 123456)",
        expectedPy: "(123456 + 450000) // 3",
        label: "300,000 items",
        hidden: true,
      },
    ],
    parSeconds: 360,
    pattern: "binarysearch",
    hints: {
      nudge: "The list is sorted, so comparing the target with one item tells you about a whole side of the list at once. Pick the item that rules out the most, whichever way the comparison goes.",
      blueprint: [
        "Keep two positions, lo and hi, marking the part of the list where the target could still be. Start them at the first and last positions.",
        "While lo has not passed hi, look at the position halfway between them.",
        "If the item there is the target, return that position.",
        "If the item is smaller than the target, the target can only be to the right. Move lo to one past the middle.",
        "If the item is bigger, the target can only be to the left. Move hi to one before the middle.",
        "When lo passes hi the range is empty, so the target is not in the list. Return -1.",
      ],
    },
    debrief: {
      summary:
        "Each comparison with the middle item rules out half of what is left, because sorted order guarantees that everything on one side is too small or too big. Halving a range of n items gets down to nothing in about log2(n) steps, so 300,000 items take at most 19 looks. Moving lo and hi past the middle, not onto it, is what makes the range shrink every time.",
      time: "O(log n)",
      space: "O(1)",
      interviewTip:
        "Off-by-one mistakes are what the interviewer is watching for. Say out loud what lo and hi mean, that both ends are still possible answers, and trace a one-item list and a missing target before you call it done.",
    },
    demo: () => {
      const film = new Film();
      const nums = [2, 5, 8, 12, 16, 23, 38];
      const target = 23;
      const at = nums.indexOf(target);
      film.add(
        "The list is sorted from smallest to largest. You are given a target and have to say where it sits.",
        cells(nums, { label: "nums", index: true }),
        text("target", target),
      );
      film.add(
        `${target} is at position ${at}, counting from zero. The answer is ${at}.`,
        cells(nums, { label: "nums", index: true, tones: { [at]: "good" } }),
        text("target", target),
        text("answer", at, "good"),
      );
      const missing = 10;
      const gap = nums.findIndex((n) => n > missing); // the first item bigger than the missing target
      film.add(
        `Now the target is ${missing}. It would belong between ${nums[gap - 1]} and ${nums[gap]}, but it is not in the list. The answer is ${nums.indexOf(missing)}.`,
        cells(nums, { label: "nums", index: true, tones: { [gap - 1]: "cool", [gap]: "cool" } }),
        text("target", missing),
        text("answer", nums.indexOf(missing), "hot"),
      );
      const mid = Math.floor((nums.length - 1) / 2);
      film.add(
        `Sorted order is the gift. Look at a single number, like ${nums[mid]}. A target of ${target} is bigger, so it cannot be at ${nums[mid]} or anywhere to its left. One look ruled out ${mid + 1} items.`,
        cells(nums, { label: "nums", index: true, tones: { ...tone(span(0, mid - 1), "dim"), [mid]: "lit" } }),
        text("target", target),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [2, 5, 8, 12, 16, 23, 38, 56, 72];
      const everywhere = span(0, nums.length - 1);
      const outside = (lo: number, hi: number) => tone(everywhere.filter((k) => k < lo || k > hi), "dim");
      const sized = (lo: number, hi: number) => (hi - lo + 1 === 1 ? "1 item" : `${hi - lo + 1} items`);

      // First search: the target is in the list. Two frames per look.
      const target = 23;
      let lo = 0;
      let hi = nums.length - 1;
      let looks = 0;
      film.add(
        "lo and hi mark the part of the list where the target could still be. At the start that is the whole list.",
        cells(nums, { label: "nums", index: true, pointers: { lo, hi } }),
        text("target", target),
        text("still possible", sized(lo, hi)),
      );
      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        looks++;
        film.add(
          `Look at the middle of the range: position ${mid}, which holds ${nums[mid]}. Compare it with the target, ${target}.`,
          cells(nums, { label: "nums", index: true, pointers: { lo, mid, hi }, tones: { ...outside(lo, hi), [mid]: "lit" } }),
          text("target", target),
          text("still possible", sized(lo, hi)),
        );
        if (nums[mid] === target) {
          film.add(
            `${nums[mid]} is the target. Return its position, ${mid}. That took ${looks} looks for a list of ${nums.length} items.`,
            cells(nums, { label: "nums", index: true, pointers: { lo, mid, hi }, tones: { ...outside(mid, mid), [mid]: "good" } }),
            text("target", target),
            text("still possible", sized(mid, mid)),
            text("answer", mid, "good"),
          );
          break;
        }
        if (nums[mid] < target) {
          lo = mid + 1;
          film.add(
            `${nums[mid]} is smaller than ${target}. The list is sorted, so everything to its left is smaller too. Move lo to one past the middle. Half the range is gone.`,
            cells(nums, { label: "nums", index: true, pointers: { lo, hi }, tones: outside(lo, hi) }),
            text("target", target),
            text("still possible", sized(lo, hi)),
          );
        } else {
          hi = mid - 1;
          film.add(
            `${nums[mid]} is bigger than ${target}, so everything to its right is bigger too. Move hi to one before the middle.`,
            cells(nums, { label: "nums", index: true, pointers: { lo, hi }, tones: outside(lo, hi) }),
            text("target", target),
            text("still possible", sized(lo, hi)),
          );
        }
      }

      // Second search: the target is missing. One frame per look.
      const missing = 10;
      lo = 0;
      hi = nums.length - 1;
      film.add(
        `Now search for ${missing}, which is not in the list. The same steps run until nothing is left in the range.`,
        cells(nums, { label: "nums", index: true, pointers: { lo, hi } }),
        text("target", missing),
        text("still possible", sized(lo, hi)),
      );
      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        const tooBig = nums[mid] > missing;
        film.add(
          tooBig
            ? `The middle holds ${nums[mid]}, which is bigger than ${missing}. Drop it and everything to its right: hi moves to position ${mid - 1}.`
            : `The middle holds ${nums[mid]}, which is smaller than ${missing}. Drop it and everything to its left: lo moves to position ${mid + 1}.`,
          cells(nums, { label: "nums", index: true, pointers: { lo, mid, hi }, tones: { ...outside(lo, hi), [mid]: "lit" } }),
          text("target", missing),
          text("still possible", sized(lo, hi)),
        );
        if (tooBig) hi = mid - 1;
        else lo = mid + 1;
      }
      film.add(
        `Now lo has moved past hi. Nothing is left in the range, so ${missing} is not in the list. Return -1.`,
        cells(nums, { label: "nums", index: true, pointers: { lo, hi }, tones: outside(lo, hi) }),
        text("target", missing),
        text("still possible", "0 items", "hot"),
        text("answer", -1, "hot"),
      );
      return film.frames;
    },
  },
];
