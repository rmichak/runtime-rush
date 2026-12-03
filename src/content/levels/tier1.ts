import type { Level } from "../types";
import { Film, cells, chars, text, tone, span } from "@/lib/viz";

/**
 * Tier 1: Plunger Lane. The very beginning.
 * Loops, strings, and the habits that carry through every later tier.
 */
export const tier1: Level[] = [
  {
    id: "fizzbuzz",
    tier: 1,
    title: "FizzBuzz",
    blurb: "Count to n, swapping in Fizz and Buzz.",
    fn: "fizzbuzz",
    starter: `def fizzbuzz(n):
    # Return a list of strings for the numbers 1 through n.
    pass
`,
    statement: `Return a list of strings, one for every whole number from 1 up to and including \`n\`.

- If the number divides evenly by 3, the string is \`"Fizz"\`.
- If it divides evenly by 5, the string is \`"Buzz"\`.
- If it divides evenly by **both**, the string is \`"FizzBuzz"\`.
- Otherwise the string is the number itself, like \`"7"\`.`,
    examples: [
      { call: "fizzbuzz(5)", result: `["1", "2", "Fizz", "4", "Buzz"]` },
      { call: "fizzbuzz(15)[-1]", result: `"FizzBuzz"`, why: "15 divides by 3 and by 5." },
    ],
    constraints: ["1 <= n <= 10,000", "Every item in the list is a string, including the numbers."],
    tests: [
      { args: [1], expected: ["1"], label: "the smallest n" },
      { args: [5], expected: ["1", "2", "Fizz", "4", "Buzz"], label: "first Fizz and first Buzz" },
      {
        args: [15],
        expected: ["1", "2", "Fizz", "4", "Buzz", "Fizz", "7", "8", "Fizz", "Buzz", "11", "Fizz", "13", "14", "FizzBuzz"],
        label: "reaches the first FizzBuzz",
      },
      {
        argsPy: "(30,)",
        expectedPy:
          "[('FizzBuzz' if i % 15 == 0 else 'Fizz' if i % 3 == 0 else 'Buzz' if i % 5 == 0 else str(i)) for i in range(1, 31)]",
        label: "two full cycles",
        hidden: true,
      },
      {
        argsPy: "(3000,)",
        expectedPy:
          "[('FizzBuzz' if i % 15 == 0 else 'Fizz' if i % 3 == 0 else 'Buzz' if i % 5 == 0 else str(i)) for i in range(1, 3001)]",
        label: "a long list",
        hidden: true,
      },
    ],
    parSeconds: 150,
    pattern: "loops",
    hints: {
      nudge: "The % operator gives the remainder of a division. 9 % 3 is 0, which is how you know 9 divides evenly by 3.",
      blueprint: [
        "Start with an empty list to collect the strings.",
        "Loop a counter from 1 through n. range() stops one short, so go to n + 1.",
        "Test the divides-by-both case first. If you test 3 first, 15 becomes Fizz and never reaches the FizzBuzz check.",
        "Then test 3, then 5. If none match, add the number converted to a string.",
        "Return the list after the loop finishes.",
      ],
    },
    debrief: {
      summary:
        "One pass over the numbers, with the most specific check first. The whole problem is about ordering your conditions so the special case is not swallowed by a general one.",
      time: "O(n)",
      space: "O(n)",
      interviewTip:
        "FizzBuzz is a check on whether you test your own code. Before you say you are done, walk through 3, 5 and 15 out loud.",
    },
    demo: () => {
      const film = new Film();
      const nums = span(1, 15);
      const say = (i: number) => (i % 15 === 0 ? "FizzBuzz" : i % 3 === 0 ? "Fizz" : i % 5 === 0 ? "Buzz" : String(i));
      film.add("Count from 1 to n. Here n is 15. Each number becomes one string in the answer.", cells(nums, { label: "numbers" }));
      const out: string[] = [];
      for (const i of nums) {
        out.push(say(i));
        const t = i % 15 === 0 ? "good" : i % 3 === 0 ? "cool" : i % 5 === 0 ? "hot" : "lit";
        const why =
          i % 15 === 0
            ? `${i} divides by 3 and by 5, so it becomes FizzBuzz.`
            : i % 3 === 0
              ? `${i} divides by 3, so it becomes Fizz.`
              : i % 5 === 0
                ? `${i} divides by 5, so it becomes Buzz.`
                : `${i} divides by neither, so it stays "${i}".`;
        film.add(why, cells(nums, { label: "numbers", tones: { [i - 1]: t } }), cells(out, { label: "answer so far", tones: { [i - 1]: t } }));
      }
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      film.add(
        "Every number gets the same three questions, asked in a fixed order. The order is what matters.",
        text("question 1", "divides by 15?"),
        text("question 2", "divides by 3?"),
        text("question 3", "divides by 5?"),
      );
      for (const i of [7, 9, 10, 15]) {
        const r3 = i % 3;
        const r5 = i % 5;
        film.add(
          `Take ${i}. Its remainder after dividing by 3 is ${r3}, and by 5 is ${r5}. A remainder of 0 means it divides evenly.`,
          text("number", i, "lit"),
          text("remainder by 3", r3, r3 === 0 ? "good" : "dim"),
          text("remainder by 5", r5, r5 === 0 ? "good" : "dim"),
        );
        const verdict = i % 15 === 0 ? "FizzBuzz" : r3 === 0 ? "Fizz" : r5 === 0 ? "Buzz" : String(i);
        film.add(
          i % 15 === 0
            ? "Both remainders are 0. The first question catches it before the Fizz question can."
            : r3 === 0
              ? "Only the remainder by 3 is 0. The second question catches it."
              : r5 === 0
                ? "Only the remainder by 5 is 0. The third question catches it."
                : "No remainder is 0. All three questions say no, so the number is kept as text.",
          text("number", i, "lit"),
          text("becomes", verdict, "good"),
        );
      }
      film.add(
        "If the Fizz question came first, 15 would stop there and come out as plain Fizz. Most specific question first.",
        text("15 with the wrong order", "Fizz", "hot"),
        text("15 with the right order", "FizzBuzz", "good"),
      );
      return film.frames;
    },
  },

  {
    id: "reverse-string",
    tier: 1,
    title: "Reverse a String",
    blurb: "Hand the text back, last character first.",
    fn: "reverse_string",
    starter: `def reverse_string(s):
    # Return s with its characters in the opposite order.
    pass
`,
    statement: `Return the string \`s\` with its characters in the opposite order.

The first character becomes the last, the second becomes second-to-last, and so on. An empty string stays empty.`,
    examples: [
      { call: `reverse_string("hello")`, result: `"olleh"` },
      { call: `reverse_string("ab")`, result: `"ba"` },
    ],
    constraints: ["0 <= len(s) <= 100,000", "s can contain spaces and punctuation. Keep them."],
    tests: [
      { args: ["hello"], expected: "olleh", label: "a plain word" },
      { args: ["ab"], expected: "ba", label: "two characters" },
      { args: [""], expected: "", label: "the empty string" },
      { args: ["Runtime Rush!"], expected: "!hsuR emitnuR", label: "spaces and punctuation", hidden: true },
      { args: ["racecar"], expected: "racecar", label: "reads the same both ways", hidden: true },
      { argsPy: "('ab' * 20000,)", expectedPy: "'ba' * 20000", label: "a very long string", hidden: true },
    ],
    parSeconds: 120,
    pattern: "strings",
    hints: {
      nudge: "A slice can take a third number, the step. Think about what a step that goes backwards would do.",
      blueprint: [
        "A Python string cannot be changed in place, so you will build a new one.",
        "Slicing takes start, stop and step. Leaving start and stop empty means the whole string.",
        "A step of -1 walks from the last character to the first.",
        "Return that slice. One line is a complete answer.",
      ],
    },
    debrief: {
      summary:
        "Slicing with a step of -1 builds the reversed copy in one pass. If slicing is banned, turn the string into a list and swap the two ends, moving inward until they meet.",
      time: "O(n)",
      space: "O(n)",
      interviewTip:
        "Mention that Python strings are immutable, so any reversal makes a copy. Then offer the two-pointer swap on a list to show you know the manual version.",
    },
    demo: () => {
      const film = new Film();
      const word = "hello";
      film.add("The input is a string. Think of it as a row of characters, each with a position.", chars(word, { label: "s", index: true }));
      const out: string[] = [];
      for (let i = word.length - 1; i >= 0; i--) {
        out.push(word[i]);
        film.add(
          `Take the character at position ${i} and place it next in the answer.`,
          chars(word, { label: "s", index: true, tones: { [i]: "lit" } }),
          cells(out, { label: "answer so far", tones: { [out.length - 1]: "good" } }),
        );
      }
      film.add("Every character has moved. The answer reads the input backwards.", chars(word, { label: "s" }), cells(out, { label: "answer", tones: tone(span(0, 4), "good") }));
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const arr = [..."hello"];
      film.add("The manual way: put the characters in a list and point at both ends.", cells(arr, { label: "characters", pointers: { left: 0, right: 4 } }));
      let l = 0;
      let r = arr.length - 1;
      while (l < r) {
        film.add(
          `Swap the characters under left and right.`,
          cells(arr, { label: "characters", pointers: { left: l, right: r }, tones: { [l]: "lit", [r]: "lit" } }),
        );
        [arr[l], arr[r]] = [arr[r], arr[l]];
        film.add(
          "Swapped. Both ends are now in their final place. Move each pointer one step inward.",
          cells(arr, { label: "characters", pointers: { left: l, right: r }, tones: { [l]: "good", [r]: "good" } }),
        );
        l++;
        r--;
      }
      film.add(
        "The pointers met in the middle, so every character is placed. The slice shortcut does this same walk for you in one line.",
        cells(arr, { label: "characters", pointers: { left: l, right: r }, tones: tone(span(0, 4), "good") }),
      );
      return film.frames;
    },
  },

  {
    id: "count-vowels",
    tier: 1,
    title: "Count the Vowels",
    blurb: "How many of a, e, i, o, u are in the text?",
    fn: "count_vowels",
    starter: `def count_vowels(s):
    # Return how many characters of s are vowels (a, e, i, o, u).
    pass
`,
    statement: `Return how many characters in the string \`s\` are vowels.

The vowels are \`a\`, \`e\`, \`i\`, \`o\` and \`u\`. Uppercase and lowercase both count, so \`"A"\` is a vowel too. The letter \`y\` is not a vowel here.`,
    examples: [
      { call: `count_vowels("hello")`, result: "2", why: "e and o." },
      { call: `count_vowels("PYTHON")`, result: "1", why: "Only the O." },
    ],
    constraints: ["0 <= len(s) <= 100,000", "s can contain any characters."],
    tests: [
      { args: ["hello"], expected: 2, label: "lowercase word" },
      { args: ["PYTHON"], expected: 1, label: "uppercase counts too" },
      { args: [""], expected: 0, label: "the empty string" },
      { args: ["rhythm"], expected: 0, label: "no vowels at all, y does not count", hidden: true },
      { args: ["Queueing Up"], expected: 6, label: "mixed case with a space", hidden: true },
      { args: ["AEIOUaeiou"], expected: 10, label: "every vowel in both cases", hidden: true },
    ],
    parSeconds: 150,
    pattern: "loops",
    hints: {
      nudge: "You can ask whether one character appears inside a string of allowed characters with the in keyword.",
      blueprint: [
        "Keep a counter that starts at 0.",
        "Look at each character of the string, one at a time.",
        "Lowercase the character before checking it, so A and a are treated the same.",
        "If it is one of a, e, i, o, u, add 1 to the counter.",
        "Return the counter after the loop.",
      ],
    },
    debrief: {
      summary:
        "This is the counting loop: start at zero, look at every item once, add one when it qualifies. Checking membership in a small fixed set of vowels is a constant-time question.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "Ask about case and about y before you write anything. Clarifying the rules first is exactly what the interviewer wants to see.",
    },
    demo: () => {
      const film = new Film();
      const word = "Queue up";
      film.add("Look at every character of the text and decide: vowel or not?", chars(word, { label: "s" }));
      let count = 0;
      const tones: Record<number, "good" | "dim"> = {};
      [...word].forEach((ch, i) => {
        const isVowel = "aeiou".includes(ch.toLowerCase());
        if (isVowel) count++;
        tones[i] = isVowel ? "good" : "dim";
        film.add(
          isVowel ? `"${ch}" is a vowel. The count goes up to ${count}.` : ch === " " ? "A space is not a vowel. The count stays." : `"${ch}" is not a vowel. The count stays at ${count}.`,
          chars(word, { label: "s", tones: { ...tones, [i]: isVowel ? "good" : "lit" } }),
          text("count", count, isVowel ? "good" : undefined),
        );
      });
      film.add(`Every character has been checked. The answer is ${count}.`, chars(word, { label: "s", tones }), text("count", count, "good"));
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const word = "Apple";
      film.add(
        "Keep one counter and one fixed list of allowed letters. Each character gets a single yes-or-no question.",
        chars(word, { label: "s" }),
        chars("aeiou", { label: "vowels" }),
        text("count", 0),
      );
      let count = 0;
      [...word].forEach((ch, i) => {
        const low = ch.toLowerCase();
        const pos = "aeiou".indexOf(low);
        film.add(
          ch !== low ? `"${ch}" is uppercase. Lowercase it to "${low}" before asking, so one list of vowels covers both cases.` : `Next character: "${ch}". Is it in the vowel list?`,
          chars(word, { label: "s", pointers: { ch: i }, tones: { [i]: "lit" } }),
          chars("aeiou", { label: "vowels", tones: pos >= 0 ? { [pos]: "lit" } : {} }),
          text("count", count),
        );
        if (pos >= 0) count++;
        film.add(
          pos >= 0 ? `Yes, "${low}" is in the list. Add 1.` : `No, "${low}" is not in the list. Leave the counter alone.`,
          chars(word, { label: "s", pointers: { ch: i }, tones: { [i]: pos >= 0 ? "good" : "dim" } }),
          chars("aeiou", { label: "vowels", tones: pos >= 0 ? { [pos]: "good" } : {} }),
          text("count", count, pos >= 0 ? "good" : undefined),
        );
      });
      return film.frames;
    },
  },

  {
    id: "find-max",
    tier: 1,
    title: "Biggest Number",
    blurb: "Find the largest value without the built-in.",
    fn: "find_max",
    starter: `def find_max(nums):
    # Return the largest number in the list. Try it without max().
    pass
`,
    statement: `Return the largest number in the list \`nums\`.

The list always has at least one number. Numbers can be negative. Python has a built-in that does this, but write the loop yourself. That loop is the thing being practiced.`,
    examples: [
      { call: "find_max([3, 1, 4, 1, 5, 9, 2, 6])", result: "9" },
      { call: "find_max([-5, -2, -9])", result: "-2", why: "The largest negative is the one closest to zero." },
    ],
    constraints: ["1 <= len(nums) <= 100,000", "-1,000,000 <= nums[i] <= 1,000,000"],
    tests: [
      { args: [[3, 1, 4, 1, 5, 9, 2, 6]], expected: 9, label: "a mixed list" },
      { args: [[-5, -2, -9]], expected: -2, label: "all negative numbers" },
      { args: [[7]], expected: 7, label: "a single number" },
      { args: [[2, 2, 2]], expected: 2, label: "all the same", hidden: true },
      { args: [[-1]], expected: -1, label: "one negative number", hidden: true },
      { args: [[10, 9, 8, 7]], expected: 10, label: "the biggest comes first", hidden: true },
      { argsPy: "(list(range(-50000, 50000)),)", expected: 49999, label: "a very long list", hidden: true },
    ],
    parSeconds: 150,
    pattern: "loops",
    hints: {
      nudge: "Your best-so-far has to start as something that is really in the list. Starting it at 0 breaks when every number is negative.",
      blueprint: [
        "Keep a variable for the best number seen so far.",
        "Start it as the first number in the list, not as 0.",
        "Walk through the rest of the list.",
        "Whenever a number is bigger than the best so far, replace the best with it.",
        "Return the best once the loop ends.",
      ],
    },
    debrief: {
      summary:
        "Carry the best value seen so far and update it as you scan. The classic bug is starting the best at 0, which silently returns 0 for an all-negative list.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "Running-best loops show up inside many harder problems. Always say what you initialise the best to and why.",
    },
    demo: () => {
      const film = new Film();
      const nums = [3, 8, 2, 11, 5];
      film.add("One of these numbers is the largest. The job is to return it.", cells(nums, { label: "nums" }));
      film.add("Scan left to right and the largest reveals itself: nothing else beats 11.", cells(nums, { label: "nums", tones: { 3: "good", 0: "dim", 1: "dim", 2: "dim", 4: "dim" } }), text("answer", 11, "good"));
      const neg = [-5, -2, -9];
      film.add("Negative numbers follow the same rule. The largest is the one closest to zero.", cells(neg, { label: "nums", tones: { 1: "good", 0: "dim", 2: "dim" } }), text("answer", -2, "good"));
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [-5, -2, -9, -3];
      let best = nums[0];
      film.add(
        "Start the best-so-far as the first number itself. It is a real candidate, whatever its sign.",
        cells(nums, { label: "nums", tones: { 0: "cool" } }),
        text("best so far", best, "cool"),
      );
      for (let i = 1; i < nums.length; i++) {
        const beats = nums[i] > best;
        film.add(
          `Compare ${nums[i]} with the best so far, ${best}.`,
          cells(nums, { label: "nums", pointers: { i }, tones: { [i]: "lit" } }),
          text("best so far", best, "cool"),
        );
        if (beats) best = nums[i];
        film.add(
          beats ? `${nums[i]} is bigger, so it becomes the new best.` : `${nums[i]} is not bigger. The best stays ${best}.`,
          cells(nums, { label: "nums", pointers: { i }, tones: { [i]: beats ? "good" : "dim" } }),
          text("best so far", best, beats ? "good" : "cool"),
        );
      }
      film.add(
        "Had the best started at 0, no negative number would ever beat it and the answer would be 0, which is not even in the list.",
        cells(nums, { label: "nums" }),
        text("starting at 0 gives", 0, "hot"),
        text("starting at the first number gives", best, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "is-palindrome",
    tier: 1,
    title: "Palindrome Check",
    blurb: "Same forwards and backwards, ignoring the noise.",
    fn: "is_palindrome",
    starter: `def is_palindrome(s):
    # Return True if s reads the same forwards and backwards,
    # ignoring case and anything that is not a letter or digit.
    pass
`,
    statement: `Return \`True\` if the string \`s\` is a palindrome and \`False\` if it is not.

A palindrome reads the same forwards and backwards. Only letters and digits count. Ignore spaces and punctuation, and treat uppercase and lowercase as the same letter.

A string with no letters or digits at all counts as a palindrome.`,
    examples: [
      { call: `is_palindrome("A man, a plan, a canal: Panama")`, result: "True", why: `The letters spell "amanaplanacanalpanama".` },
      { call: `is_palindrome("hello")`, result: "False" },
    ],
    constraints: ["0 <= len(s) <= 100,000", "Return a real boolean, True or False."],
    tests: [
      { args: ["racecar"], expected: true, label: "a simple palindrome" },
      { args: ["hello"], expected: false, label: "not a palindrome" },
      { args: ["A man, a plan, a canal: Panama"], expected: true, label: "spaces, punctuation and capitals" },
      { args: [""], expected: true, label: "the empty string", hidden: true },
      { args: ["No lemon, no melon"], expected: true, label: "another sentence", hidden: true },
      { args: ["0P"], expected: false, label: "a digit and a letter", hidden: true },
      { args: [".,!"], expected: true, label: "nothing but punctuation", hidden: true },
      { args: ["ab_a"], expected: true, label: "an underscore is not a letter", hidden: true },
    ],
    parSeconds: 210,
    pattern: "twopointers",
    hints: {
      nudge: "Clean the text first. Once only lowercase letters and digits are left, the question becomes much smaller.",
      blueprint: [
        "Build a cleaned version: keep only characters that are letters or digits, lowercased. str.isalnum() answers the letter-or-digit question.",
        "Now compare the cleaned text with itself reversed. If they match, it is a palindrome.",
        "Or, without reversing: point at both ends of the cleaned text and walk inward, checking that each pair matches.",
        "Return False at the first mismatch and True if the pointers meet.",
      ],
    },
    debrief: {
      summary:
        "Normalise first, then compare from both ends toward the middle. Separating the cleaning step from the checking step keeps each part simple.",
      time: "O(n)",
      space: "O(n) for the cleaned copy, or O(1) with two pointers that skip in place",
      interviewTip:
        "After the clean-and-reverse answer, offer the two-pointer version that skips punctuation in place. It uses no extra memory, and interviewers often ask for it next.",
    },
    demo: () => {
      const film = new Film();
      const raw = "Taco cat!";
      film.add("Does this read the same forwards and backwards? Spaces, punctuation and capitals do not count.", chars(raw, { label: "s" }));
      const keep: Record<number, "good" | "dim"> = {};
      [...raw].forEach((ch, i) => (keep[i] = /[a-z0-9]/i.test(ch) ? "good" : "dim"));
      film.add("Only letters and digits matter. The space and the exclamation mark are ignored.", chars(raw, { label: "s", tones: keep }));
      const clean = "tacocat";
      film.add("Lowercased and with the noise removed, this is what gets compared.", chars(clean, { label: "what counts" }));
      film.add("Read it from either end and the letters match all the way in. It is a palindrome.", chars(clean, { label: "what counts", tones: tone(span(0, 6), "good") }), text("answer", "True", "good"));
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const clean = "tacocat";
      let l = 0;
      let r = clean.length - 1;
      film.add("After cleaning, put one pointer at each end.", chars(clean, { label: "cleaned", pointers: { left: l, right: r } }));
      const done: number[] = [];
      while (l < r) {
        film.add(
          `Compare "${clean[l]}" on the left with "${clean[r]}" on the right. They match, so move both pointers inward.`,
          chars(clean, { label: "cleaned", pointers: { left: l, right: r }, tones: { ...tone(done, "good"), [l]: "lit", [r]: "lit" } }),
        );
        done.push(l, r);
        l++;
        r--;
      }
      film.add("The pointers met without a mismatch. Palindrome.", chars(clean, { label: "cleaned", pointers: { left: l, right: r }, tones: tone(span(0, 6), "good") }), text("answer", "True", "good"));
      const bad = "tacobat";
      film.add(
        "On a non-palindrome the walk stops early. Here the third pair is c against b, so the answer is False right away.",
        chars(bad, { label: "another input", pointers: { left: 2, right: 4 }, tones: { 0: "good", 6: "good", 1: "good", 5: "good", 2: "hot", 4: "hot" } }),
        text("answer", "False", "hot"),
      );
      return film.frames;
    },
  },

  {
    id: "fibonacci",
    tier: 1,
    title: "Fibonacci",
    blurb: "Each number is the sum of the two before it.",
    fn: "fib",
    starter: `def fib(n):
    # Return the nth Fibonacci number, where fib(0) is 0 and fib(1) is 1.
    pass
`,
    statement: `Return the \`n\`th Fibonacci number.

The sequence starts \`0, 1\`, and every number after that is the sum of the two before it: \`0, 1, 1, 2, 3, 5, 8, 13, ...\`

Counting starts at zero, so \`fib(0)\` is \`0\` and \`fib(1)\` is \`1\`.

Watch the clock on the big inputs. An answer that works for small \`n\` can be far too slow for \`n = 60\`.`,
    examples: [
      { call: "fib(6)", result: "8", why: "0, 1, 1, 2, 3, 5, 8" },
      { call: "fib(1)", result: "1" },
    ],
    constraints: ["0 <= n <= 90", "Must finish quickly even for the largest n."],
    tests: [
      { args: [0], expected: 0, label: "the first number" },
      { args: [1], expected: 1, label: "the second number" },
      { args: [6], expected: 8, label: "a small n" },
      { args: [2], expected: 1, label: "the first sum", hidden: true },
      { args: [20], expected: 6765, label: "a medium n", hidden: true },
      { args: [60], expected: 1548008755920, label: "too big for the slow way", hidden: true },
      // Written as Python: this is past what a JavaScript number can hold exactly.
      { args: [90], expectedPy: "2880067194370816120", label: "the largest n", hidden: true },
    ],
    parSeconds: 240,
    pattern: "dp",
    hints: {
      nudge: "You only ever need the last two numbers to make the next one. Nothing older has to be remembered or recomputed.",
      blueprint: [
        "Handle the two starting values: n of 0 gives 0 and n of 1 gives 1.",
        "Keep two variables holding the previous two Fibonacci numbers. They start as 0 and 1.",
        "Repeat n - 1 times: the next number is their sum, then slide both variables forward by one.",
        "Return the newer of the two variables.",
        "Avoid the version where the function calls itself twice. It recomputes the same values over and over and takes billions of steps for n = 60.",
      ],
    },
    debrief: {
      summary:
        "Building upward from the two starting values takes one step per number. The tempting recursive version branches in two at every call, so its work doubles with each increase in n.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "This is the standard opener for dynamic programming. Name the slow recursive version, say why it repeats work, then give the bottom-up loop.",
    },
    demo: () => {
      const film = new Film();
      const seq = [0, 1];
      film.add("The sequence starts with 0 and 1. Positions are counted from zero.", cells(seq, { label: "sequence", index: true }));
      for (let i = 2; i <= 8; i++) {
        const next = seq[i - 1] + seq[i - 2];
        seq.push(next);
        film.add(
          `${seq[i - 2]} + ${seq[i - 1]} = ${next}. Each new number is the sum of the two before it.`,
          cells(seq, { label: "sequence", index: true, tones: { [i - 2]: "cool", [i - 1]: "cool", [i]: "lit" } }),
        );
      }
      film.add("fib(6) asks for the number at position 6, which is 8.", cells(seq, { label: "sequence", index: true, tones: { 6: "good" } }), text("fib(6)", 8, "good"));
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      film.add(
        "The slow way asks for fib(5) by asking for fib(4) and fib(3), which each ask for two more. The same questions get asked again and again.",
        cells(["fib(5)"], { label: "1 call" }),
        cells(["fib(4)", "fib(3)"], { label: "2 calls" }),
        cells(["fib(3)", "fib(2)", "fib(2)", "fib(1)"], { label: "4 calls", tones: { 0: "hot", 1: "hot", 2: "hot" } }),
      );
      film.add("The calls roughly double each level down. For n = 60 that is more than a trillion calls.", text("calls for n = 20", "about 22 thousand"), text("calls for n = 60", "over 1 trillion", "hot"));
      let a = 0;
      let b = 1;
      film.add("The fast way keeps just two numbers, the previous pair, and slides them forward.", text("older", a, "cool"), text("newer", b, "cool"));
      for (let step = 2; step <= 6; step++) {
        const next = a + b;
        film.add(`Step to position ${step}: add the pair to get ${next}.`, text("older", a, "cool"), text("newer", b, "cool"), text("next", next, "lit"));
        a = b;
        b = next;
        film.add("Slide forward: the newer number becomes the older one, and the sum becomes the newer one.", text("older", a, "cool"), text("newer", b, "good"));
      }
      film.add("Five small steps reach fib(6) = 8. Reaching fib(60) takes 59 steps, not a trillion calls.", text("fib(6)", b, "good"));
      return film.frames;
    },
  },
];
