import type { Level } from "../types";
import { Film, cells, chars, dict, text, tone, span, type Tone } from "@/lib/viz";

/**
 * First Ball: the warm-up table for people who have never programmed.
 * Each level teaches one new idea and leans on the ones before it. Nothing is timed.
 */

/** Python's remainder, which never comes out negative for a positive divisor. */
const pyMod = (n: number, m: number) => ((n % m) + m) % m;

/** The first position where two strings differ. */
function firstDiff(a: string, b: string): number {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
}

const greet = (name: string) => `Hello, ${name}!`;

/** The museum's prices in ticket-price. */
const ticketPrice = (age: number) => (age < 6 ? 0 : age < 18 ? 7 : 15);

/** Positions of every character in `word` equal to `letter`. */
const matches = (word: string, letter: string) => span(0, word.length - 1).filter((i) => word[i] === letter);

/** Shades n things two at a time, alternating colors, with a lone leftover in red. */
function pairTones(n: number): Record<number, Tone> {
  const out: Record<number, Tone> = {};
  for (let i = 0; i < n; i++) {
    out[i] = n % 2 === 1 && i === n - 1 ? "hot" : Math.floor(i / 2) % 2 === 0 ? "good" : "cool";
  }
  return out;
}

export const firstBall: Level[] = [
  {
    id: "say-hello",
    tier: 0,
    table: "first-ball",
    prep: ["functions", "strings"],
    title: "Hello, World",
    blurb: "Write your first function and hand back a greeting.",
    fn: "say_hello",
    starter: `def say_hello():
    # Hand back the text "Hello, world!" using return.
    # Delete the word pass and write your line in its place.
    pass
`,
    statement: `A program is a list of instructions that the computer carries out in order. You can group some instructions under a name and run them whenever you like; that named group is called a **function**. The \`def\` line gives the function its name, and the lines indented under it are its body. The word \`return\` hands a value back to whoever ran the function, and the function stops there. Text goes inside quotes, so \`return "Good morning"\` hands back the words Good morning.

Your task: make \`say_hello()\` hand back the text \`"Hello, world!"\`. Every character has to match: the capital H, the comma, the space and the exclamation mark at the end.

The starter has the word \`pass\` where your line goes. \`pass\` means "do nothing" and only holds the place. Replace it with your \`return\` line, at the same indent.`,
    examples: [{ call: "say_hello()", result: `"Hello, world!"`, why: "The function takes nothing in, so the round brackets are empty." }],
    constraints: ["The function takes no input.", "The text must match exactly, including the capital H, the comma, the space and the mark at the end."],
    tests: [{ args: [], expected: "Hello, world!", label: "hands back the exact greeting" }],
    parSeconds: 120,
    pattern: "basics",
    hints: {
      nudge: `Look at the \`return "Good morning"\` example in the problem. Your line has the same shape, with different words inside the quotes.`,
      blueprint: [
        "Delete the word `pass`, but keep the four spaces in front of it. Those spaces are what put your line inside the function.",
        "Type the word `return`, then one space.",
        "Then type the text in double quotes: an opening quote mark, the words Hello, world! exactly as the task shows them, and a closing quote mark.",
        "Press Run. If the test fails, compare your text with the expected text one character at a time.",
      ],
    },
    debrief: {
      summary:
        "You wrote a function. The def line gave it a name, and the return line handed a value back to the code that ran it. Every level from here has that same shape: something goes in, your function works on it, and return hands the result back.",
      time: "O(1)",
      space: "O(1)",
      interviewTip:
        "Python compares text exactly, so a small h or a missing comma makes a different value. When a test fails, read the expected value and your value side by side before you change anything.",
    },
    demo: () => {
      const film = new Film();
      const goal = "Hello, world!";
      film.add(
        "This function takes nothing in. When it runs, it hands back one piece of text.",
        text("goes in", "nothing"),
        text("comes out", `"${goal}"`, "good"),
      );
      const marks = span(0, goal.length - 1).filter((i) => !/[A-Za-z]/.test(goal[i]));
      film.add(
        `The text is ${goal.length} characters long. The comma, the space and the mark at the end are characters too, and each one has to be there.`,
        chars(goal, { label: "the text", tones: tone(marks, "lit") }),
      );
      const wrongs: [string, string][] = [
        ["hello, world!", "A small h makes it a different piece of text. Python compares every character, so this would not pass."],
        ["Hello world!", "Leaving out the comma also makes it different text. The test would fail here too."],
      ];
      for (const [wrong, why] of wrongs) {
        film.add(why, chars(wrong, { label: "not this", tones: { [firstDiff(wrong, goal)]: "hot" } }), chars(goal, { label: "expected" }));
      }
      film.add(
        "These characters, in this order, are what the test expects.",
        chars(goal, { label: "expected", tones: tone(span(0, goal.length - 1), "good") }),
        text("comes out", `"${goal}"`, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const goal = "Hello, world!";
      const steps = ["call", "find def", "run body", "return"];
      const at = (k: number) => cells(steps, { label: "what happens", pointers: { now: k }, tones: { ...tone(span(0, k - 1), "dim"), [k]: "lit" } });
      film.add(
        "To check your work, the game runs your function: it writes the name with round brackets after it. The brackets are empty because this function takes nothing in.",
        at(0),
        text("the game writes", "say_hello()", "lit"),
      );
      film.add("Python finds the def line with that name and runs the indented lines under it, from the top down.", at(1), text("Python looks for", "def say_hello():", "lit"));
      film.add(
        "A line that starts with a hash mark is a comment: a note for people. Python skips it and moves to the next line.",
        at(2),
        text("skipped", "# a note for people", "dim"),
      );
      film.add(
        "The return line hands the text back to the game, and the function stops right there. A line after a return would never run.",
        at(3),
        text("handed back", `"${goal}"`, "good"),
      );
      film.add(
        "The game compares what came back with what it expected, character by character. They match, so the test passes.",
        chars(goal, { label: "you handed back", tones: tone(span(0, goal.length - 1), "good") }),
        chars(goal, { label: "expected", tones: tone(span(0, goal.length - 1), "good") }),
      );
      film.add(
        "With pass instead of a return line, the function reaches its end without handing anything back. Python then gives back None, a value that means nothing, and the test fails.",
        text("handed back", "None", "hot"),
        text("expected", `"${goal}"`),
      );
      return film.frames;
    },
  },

  {
    id: "add-two",
    tier: 0,
    table: "first-ball",
    prep: ["functions", "variables", "arithmetic"],
    title: "Add Two Numbers",
    blurb: "Take in two numbers and hand back their sum.",
    fn: "add_two",
    starter: `def add_two(a, b):
    # a and b hold the two numbers you were given.
    # Return their sum.
    pass
`,
    statement: `A function can also take values in. You name them inside the round brackets of the \`def\` line, like \`a\` and \`b\` here, and inside the function each name holds whatever value it was given. These names are called **parameters**. When the game runs \`add_two(3, 4)\`, your code runs with \`a\` holding 3 and \`b\` holding 4. Python does arithmetic with the usual signs: \`+\` adds, \`-\` subtracts and \`*\` multiplies, so \`return a - b\` would hand back the difference.

Your task: make \`add_two(a, b)\` return the sum of \`a\` and \`b\`. The numbers can be negative or zero.`,
    examples: [
      { call: "add_two(3, 4)", result: "7" },
      { call: "add_two(-5, 2)", result: "-3", why: "Adding 2 to -5 moves up two steps, to -3." },
    ],
    constraints: ["`a` and `b` are whole numbers from -1,000 to 1,000."],
    tests: [
      { args: [3, 4], expected: 7, label: "two small numbers" },
      { args: [10, 25], expected: 35, label: "two larger numbers" },
      { args: [-5, 2], expected: -3, label: "a negative number" },
      { args: [0, 0], expected: 0, label: "two zeros" },
    ],
    parSeconds: 120,
    pattern: "basics",
    hints: {
      nudge: "Inside the function, `a` and `b` already hold the two numbers. You do not need to know which numbers they are: write the sum using the names.",
      blueprint: [
        "Delete the `pass` line, keeping its indent for your new line.",
        "Begin the line with `return`, the word that hands a value back.",
        "After it, write the first parameter's name, a plus sign, and the second parameter's name.",
        "Press Run. The same line works for every pair of numbers, because the names hold different values on each call.",
      ],
    },
    debrief: {
      summary:
        "Parameters are how a function receives its input. The same line gave the right answer for 3 and 4 and for -5 and 2, because a and b held different values each time the function ran. That is what makes a function worth writing: you write it once and it works for every input.",
      time: "O(1)",
      space: "O(1)",
      interviewTip:
        "Every level from here starts the same way: read the def line and ask what each parameter holds. Knowing exactly what comes in is the first step of every problem, at every level of difficulty.",
    },
    demo: () => {
      const film = new Film();
      const calls: [number, number][] = [
        [3, 4],
        [10, 25],
        [-5, 2],
        [0, 0],
      ];
      const [a0, b0] = calls[0];
      film.add("This function receives two numbers, a and b, and hands back one number: their sum.", text("a", a0), text("b", b0), text("comes out", a0 + b0, "good"));
      for (const [a, b] of calls.slice(1)) {
        const note =
          a < 0 || b < 0
            ? `Negative numbers work the same way. ${a} plus ${b} is ${a + b}.`
            : a === 0 && b === 0
              ? "Zero plus zero is zero."
              : `Another call, other numbers. Now a is ${a} and b is ${b}, and the sum is ${a + b}.`;
        film.add(note, text("a", a), text("b", b), text("comes out", a + b, "good"));
      }
      film.add(
        "Your one line of code has to give the right sum for every pair the game tries.",
        dict(
          calls.map(([a, b]) => [`${a} and ${b}`, a + b] as [string, number]),
          { label: "numbers in, sum out" },
        ),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const runs: [number, number][] = [
        [3, 4],
        [-5, 2],
      ];
      const [a, b] = runs[0];
      film.add(
        "The game runs the function with two values inside the round brackets.",
        text("the game writes", `add_two(${a}, ${b})`, "lit"),
        text("a", "not set yet", "dim"),
        text("b", "not set yet", "dim"),
      );
      film.add(`The first value goes into the first parameter. Now a holds ${a}.`, text("the game writes", `add_two(${a}, ${b})`), text("a", a, "lit"), text("b", "not set yet", "dim"));
      film.add(`The second value goes into the second parameter. Now b holds ${b}.`, text("the game writes", `add_two(${a}, ${b})`), text("a", a), text("b", b, "lit"));
      film.add(`The body runs. The plus sign adds what a holds to what b holds: ${a} plus ${b} is ${a + b}.`, text("a", a), text("b", b), text("a + b", a + b, "lit"));
      film.add(`Return hands ${a + b} back. The game expected ${a + b}, so the test passes.`, text("handed back", a + b, "good"), text("expected", a + b, "good"));
      const [c, d] = runs[1];
      film.add(
        `On the next call the same names hold new values. With ${c} and ${d}, the very same line hands back ${c + d}.`,
        text("the game writes", `add_two(${c}, ${d})`),
        text("a", c, "lit"),
        text("b", d, "lit"),
        text("handed back", c + d, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "make-greeting",
    tier: 0,
    table: "first-ball",
    prep: ["strings", "functions", "variables"],
    title: "Make a Greeting",
    blurb: "Greet anyone by name.",
    fn: "make_greeting",
    starter: `def make_greeting(name):
    # name holds some text, like "Ada".
    # Return a greeting for that name, like "Hello, Ada!"
    pass
`,
    statement: `Text inside quotes, like \`"Ada"\` or \`"good night"\`, is called a **string**, because it is a string of characters in a row. The same \`+\` sign that adds numbers also joins strings: it puts the second string right after the first, so \`"rain" + "bow"\` gives \`"rainbow"\`. Nothing goes between the pieces unless you put it there. A space has to be inside the quotes of one of them: \`"good" + " night"\` gives \`"good night"\`. A parameter can hold a string as well as a number.

Your task: make \`make_greeting(name)\` return a greeting for \`name\`: the word Hello, a comma, one space, the name, and an exclamation mark. For the name \`"Ada"\` that is \`"Hello, Ada!"\`.

The name may contain a space, like \`"Mei Lin"\`. Keep it exactly as it is.`,
    examples: [
      { call: `make_greeting("Ada")`, result: `"Hello, Ada!"` },
      { call: `make_greeting("Mei Lin")`, result: `"Hello, Mei Lin!"`, why: "The name goes in unchanged, space and all." },
    ],
    constraints: ["`name` is a string of 1 to 30 characters: letters, and sometimes a space."],
    tests: [
      { args: ["Ada"], expected: "Hello, Ada!", label: "the name Ada" },
      { args: ["Kofi"], expected: "Hello, Kofi!", label: "another name" },
      { args: ["Mei Lin"], expected: "Hello, Mei Lin!", label: "a name with a space in it" },
      { args: ["Jo"], expected: "Hello, Jo!", label: "a short name" },
    ],
    parSeconds: 150,
    pattern: "basics",
    hints: {
      nudge: "Split the greeting for Ada into three parts: the part before the name, the name, and the part after it. Which of those changes from call to call, and which parameter holds it?",
      blueprint: [
        "Write the part before the name as a string in quotes: the word Hello, a comma and one space.",
        "Join the parameter `name` onto it with a plus sign. Do not put quotes around `name`: you want the value it holds, not the four letters n, a, m, e.",
        "Join one more string with another plus sign: the exclamation mark, in quotes.",
        "Put `return` in front of the whole thing. Press Run, and if a test fails, check the space after the comma first.",
      ],
    },
    debrief: {
      summary:
        "You joined strings with the plus sign, which glues one piece of text onto the end of another with nothing in between. The quoted parts stayed the same on every call, and the parameter supplied the part that changed. Joining copies every character into a new string, so the work grows with the length of the name.",
      time: "O(n)",
      space: "O(n)",
      interviewTip:
        "Watch the spaces. Text that looks right at a glance can still be one space off, and Python compares every character. When a test fails, line the expected text up against yours and read across.",
    },
    demo: () => {
      const film = new Film();
      const first = "Ada";
      film.add(
        "This function receives one string, a name, and hands back a greeting built around it.",
        text("name", `"${first}"`),
        text("comes out", `"${greet(first)}"`, "good"),
      );
      const notes: Record<string, string> = {
        Ada: "The highlighted letters came from the name. The rest is the same for every name: Hello, a comma, a space, and the mark at the end.",
        Kofi: "With Kofi, only the highlighted part changes. The fixed text around it stays put.",
        "Mei Lin": "A name with a space in it goes in unchanged, space and all.",
      };
      for (const [name, note] of Object.entries(notes)) {
        const out = greet(name);
        const start = out.indexOf(name);
        film.add(
          note,
          chars(out, { label: "comes out", tones: { ...tone(span(0, out.length - 1), "cool"), ...tone(span(start, start + name.length - 1), "lit") } }),
        );
      }
      const goal = greet(first);
      const wrong = "Hello,Ada!";
      film.add(
        "Without the space after the comma it is a different piece of text, and the test fails.",
        chars(wrong, { label: "not this", tones: { [firstDiff(wrong, goal)]: "hot" } }),
        chars(goal, { label: "expected" }),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const name = "Ada";
      const head = "Hello, ";
      const tail = "!";
      film.add(
        "Build the greeting from three pieces. The first and the last never change. The middle one is whatever the parameter holds.",
        cells([`"${head}"`, `"${name}"`, `"${tail}"`], { label: "pieces", tones: { 0: "cool", 1: "lit", 2: "cool" } }),
      );
      film.add(
        "Start with the first piece. Its last character is a space, so the name will not touch the comma.",
        chars(head, { label: "built so far", tones: { [head.length - 1]: "lit" } }),
      );
      const middle = head + name;
      film.add(
        "The plus sign joins the name onto the end, with nothing added in between.",
        chars(middle, { label: "built so far", tones: tone(span(head.length, middle.length - 1), "lit") }),
      );
      const whole = middle + tail;
      film.add("One more plus sign joins the closing piece.", chars(whole, { label: "built so far", tones: { [whole.length - 1]: "lit" } }));
      film.add(
        "That whole string is what return hands back.",
        chars(whole, { label: "built so far", tones: tone(span(0, whole.length - 1), "good") }),
        text("handed back", `"${whole}"`, "good"),
      );
      const next = "Kofi";
      film.add(
        `On the next call the parameter holds ${next}. The fixed pieces stay the same and only the middle one changes.`,
        cells([`"${head}"`, `"${next}"`, `"${tail}"`], { label: "pieces", tones: { 0: "cool", 1: "lit", 2: "cool" } }),
        text("handed back", `"${greet(next)}"`, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "is-even",
    tier: 0,
    table: "first-ball",
    prep: ["arithmetic", "conditionals", "functions"],
    title: "Even or Odd",
    blurb: "Tell whether a number is even.",
    fn: "is_even",
    starter: `def is_even(n):
    # Return True if n is even, or False if it is odd.
    # A comparison gives back True or False all by itself.
    pass
`,
    statement: `The \`%\` sign gives the **remainder** of a division: what is left over after a number is split into equal groups. \`17 % 5\` is 2, because 17 makes three groups of 5 with 2 left over. To ask a yes or no question about two values, you write a **comparison**. \`==\` asks whether they are equal (two equals signs, because a single \`=\` stores a value instead), and \`<\`, \`>\` and \`!=\` ask less than, greater than and not equal. The answer is one of two special values, \`True\` or \`False\`, written with a capital letter and no quotes, so \`17 % 5 == 2\` is \`True\`.

Your task: make \`is_even(n)\` return \`True\` when the whole number \`n\` is even and \`False\` when it is odd.

- A number is even when it splits into pairs with nothing left over, like 8. It is odd when one is left over, like 7.
- Zero is even. Negative numbers follow the same rule: -6 is even and -3 is odd.
- Return the values \`True\` and \`False\` themselves, not the strings \`"True"\` and \`"False"\`.`,
    examples: [
      { call: "is_even(10)", result: "True" },
      { call: "is_even(7)", result: "False", why: "7 makes three pairs with 1 left over." },
    ],
    constraints: ["`n` is a whole number from -1,000 to 1,000.", "Return `True` or `False`, not a string."],
    tests: [
      { args: [10], expected: true, label: "an even number" },
      { args: [7], expected: false, label: "an odd number" },
      { args: [1], expected: false, label: "the number 1" },
      { args: [-6], expected: true, label: "a negative even number" },
      { args: [0], expected: true, label: "zero", hidden: true },
      { args: [-3], expected: false, label: "a negative odd number", hidden: true },
    ],
    parSeconds: 180,
    pattern: "basics",
    hints: {
      nudge: "Think about what is left over when an even number is split into pairs, and what is left over for an odd one. Then ask about that leftover with a comparison.",
      blueprint: [
        "Use `%` to find the remainder when `n` is divided by 2. Even numbers leave 0 and odd numbers leave 1.",
        "Compare that remainder with 0 using `==`, two equals signs.",
        "The comparison already produces `True` or `False`, so put `return` in front of it and hand it back as it is.",
        "Press Run, and check in your head that 0 and -3 come out right too.",
      ],
    },
    debrief: {
      summary:
        "The remainder sign turned an everyday question, does this split into pairs, into arithmetic, and the comparison turned the answer into True or False. A comparison is a value like any other, so you can return it directly. True and False are called booleans, and every decision in the levels ahead runs on one.",
      time: "O(1)",
      space: "O(1)",
      interviewTip:
        "Test the edge values. Zero and negative numbers are where remainder checks most often go wrong, so run them through your code in your head before you trust it.",
    },
    demo: () => {
      const film = new Film();
      film.add(
        "This function receives one whole number and hands back True or False: True if the number is even, False if it is odd.",
        text("n", 10),
        text("comes out", "True", "good"),
      );
      for (const n of [7, 10]) {
        const pairs = Math.floor(n / 2);
        const odd = n % 2 === 1;
        film.add(
          odd
            ? `Split ${n} things into pairs: ${pairs} pairs, and one left over. ${n} is odd, so the answer is False.`
            : `Split ${n} things into pairs: ${pairs} pairs, with nothing left over. ${n} is even, so the answer is True.`,
          cells(span(1, n), { label: `${n} things`, tones: pairTones(n) }),
          text("comes out", odd ? "False" : "True", odd ? "cool" : "good"),
        );
      }
      film.add(
        "Zero is even: there is nothing to pair up and nothing left over. Negative numbers follow the same rule.",
        text("is_even(0)", pyMod(0, 2) === 0 ? "True" : "False", "good"),
        text("is_even(-6)", pyMod(-6, 2) === 0 ? "True" : "False", "good"),
        text("is_even(-3)", pyMod(-3, 2) === 0 ? "True" : "False", "cool"),
      );
      film.add(
        "The answer is the value True or False itself, with no quotes around it. The string with quotes is text, and it would not pass.",
        text("right", "True", "good"),
        text("wrong", `"True"`, "hot"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      film.add(
        "Divide by 2 and look at what is left over. Every whole number leaves either 0 or 1.",
        text("even numbers leave", 0, "good"),
        text("odd numbers leave", 1, "cool"),
      );
      const notes: Record<number, string> = {
        10: "10 is five 2s exactly. The remainder is 0, so the comparison with 0 gives True.",
        7: "7 is three 2s with 1 over. The remainder is 1, so the comparison with 0 gives False.",
        0: "0 is no 2s and nothing over. The remainder is 0, so the comparison gives True.",
        [-3]: "Python keeps the remainder at 0 or 1 even for negative numbers. For -3 it is 1, so the comparison gives False.",
      };
      for (const n of [10, 7, 0, -3]) {
        const r = pyMod(n, 2);
        const even = r === 0;
        film.add(
          notes[n],
          text("n", n, "lit"),
          text("remainder after dividing by 2", r),
          text("remainder equals 0", even ? "True" : "False", even ? "good" : "cool"),
        );
      }
      film.add(
        "The comparison is already True or False, which is exactly what the function should hand back. Return it as it is.",
        text("remainder equals 0", "True or False"),
        text("handed back", "that same value", "good"),
      );
      return film.frames;
    },
  },

  {
    id: "bigger-of-two",
    tier: 0,
    table: "first-ball",
    prep: ["conditionals", "functions"],
    title: "The Bigger One",
    blurb: "Pick the larger of two numbers.",
    fn: "bigger",
    starter: `def bigger(a, b):
    # Return whichever of a and b is larger.
    # If they are equal, return either one.
    pass
`,
    statement: `Sometimes a function has to choose between two things to do. An \`if\` line asks a question and ends with a colon, and the lines indented under it run only when the answer is \`True\`. An \`else:\` line, lined up with the \`if\`, starts the lines that run when the answer is \`False\`. Exactly one of the two paths runs, never both. For example:

- \`if temperature < 10:\` asks the question, and an indented \`return "coat"\` under it runs only on cold days.
- \`else:\` sits at the same indent as the \`if\`, and an indented \`return "t-shirt"\` under it runs on every other day.

Your task: make \`bigger(a, b)\` return whichever of the two numbers is larger. If they are equal, return that value. The numbers can be negative.`,
    examples: [
      { call: "bigger(3, 9)", result: "9" },
      { call: "bigger(-4, -10)", result: "-4", why: "-4 is closer to zero, so it is the larger of the two." },
    ],
    constraints: ["`a` and `b` are whole numbers from -1,000 to 1,000."],
    tests: [
      { args: [3, 9], expected: 9, label: "the second number is larger" },
      { args: [12, 5], expected: 12, label: "the first number is larger" },
      { args: [-4, -10], expected: -4, label: "two negative numbers" },
      { args: [7, 7], expected: 7, label: "two equal numbers", hidden: true },
    ],
    parSeconds: 180,
    pattern: "basics",
    hints: {
      nudge: "There are only two cases: `a` is larger, or it is not. Ask about one of them with `if`, and let `else` take everything else, a tie included.",
      blueprint: [
        "Write an `if` line that asks whether `a` is greater than `b`, and end it with a colon.",
        "Under it, indented four more spaces, return `a`.",
        "Line up an `else:` with the `if`. Under it, indented, return `b`.",
        "Check the tie in your head: when the two are equal, the question is `False`, so `b` comes back, and that is the right value.",
      ],
    },
    debrief: {
      summary:
        "An if and else pair splits the code into two paths, and the question on the if line decides which one runs. Because else catches every case the question turns down, the tie needed no extra code. Python's built-in max() makes this same choice for you, and now you know what it does inside.",
      time: "O(1)",
      space: "O(1)",
      interviewTip:
        "Whenever you write a comparison, ask what happens when the two sides are equal. Ties and edges are where most wrong answers hide, in these levels and in real programs.",
    },
    demo: () => {
      const film = new Film();
      const pairs: [number, number, string][] = [
        [3, 9, "9 is larger than 3, so 9 comes back."],
        [12, 5, "Here the first number is the larger one, so 12 comes back."],
        [-4, -10, "With negative numbers, the one closer to zero is larger. -4 is larger than -10."],
        [7, 7, "When the two numbers are equal, that value is the answer."],
      ];
      film.add("This function receives two numbers and hands back the larger one.", text("a", pairs[0][0]), text("b", pairs[0][1]));
      for (const [a, b, note] of pairs) {
        const winner = Math.max(a, b);
        const tones: Record<number, Tone> = a === b ? { 0: "good", 1: "good" } : a > b ? { 0: "good", 1: "dim" } : { 0: "dim", 1: "good" };
        film.add(note, cells([a, b], { label: "a and b", tones }), text("comes out", winner, "good"));
      }
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      film.add(
        "The if line asks one question: is a greater than b? The answer picks the path.",
        text("the question", "is a greater than b?", "lit"),
        text("when True", "hand back a"),
        text("when False", "hand back b"),
      );
      for (const [a, b] of [
        [3, 9],
        [12, 5],
        [7, 7],
      ]) {
        const yes = a > b;
        film.add(
          `a is ${a} and b is ${b}. Is ${a} greater than ${b}? ${yes ? "Yes" : "No"}, so the question gives ${yes ? "True" : "False"}.`,
          text("a", a),
          text("b", b),
          text("a > b", yes ? "True" : "False", yes ? "good" : "hot"),
        );
        film.add(
          yes
            ? `True, so Python runs the lines under the if, which return a. The else lines are skipped. ${a} comes back.`
            : a === b
              ? `False again, because ${a} is not greater than ${b}. The else path returns b, which is ${b}. Both numbers are ${a}, so that is right with no extra code.`
              : `False, so Python skips the lines under the if and runs the lines under else, which return b. ${b} comes back.`,
          text("path taken", yes ? "if" : "else", "lit"),
          text("handed back", yes ? a : b, "good"),
        );
      }
      return film.frames;
    },
  },

  {
    id: "ticket-price",
    tier: 0,
    table: "first-ball",
    prep: ["conditionals", "functions", "variables"],
    title: "Ticket Price",
    blurb: "Charge the right price for every age.",
    fn: "ticket_price",
    starter: `def ticket_price(age):
    # Under 6 pays 0.  6 through 17 pays 7.  18 and older pays 15.
    # Return the price for this age.
    pass
`,
    statement: `When there are more than two paths, \`elif\` (short for "else if") adds another question between the \`if\` and the \`else\`. Python asks the questions from the top down, runs the lines under the first one whose answer is \`True\`, and skips the rest. The \`else\` lines run only when every question said \`False\`. Two more comparison signs help at the edges: \`<=\` asks "less than or equal to" and \`>=\` asks "greater than or equal to". For example, for a test score:

- \`if score >= 90:\` is asked first.
- \`elif score >= 50:\` is asked only when the first answer was \`False\`.
- \`else:\` catches every score that is left.

Your task: a science museum charges by age. Make \`ticket_price(age)\` return the price in dollars, as a whole number:

- under 6: free, so return \`0\`
- from 6 up to and including 17: return \`7\`
- 18 and older: return \`15\`

Before you run, decide where the edge ages land: 5, 6, 17 and 18.`,
    examples: [
      { call: "ticket_price(4)", result: "0" },
      { call: "ticket_price(11)", result: "7" },
      { call: "ticket_price(35)", result: "15" },
    ],
    constraints: ["`age` is a whole number from 0 to 120.", "Prices are whole numbers of dollars."],
    tests: [
      { args: [3], expected: 0, label: "a young child gets in free" },
      { args: [11], expected: 7, label: "a child pays the middle price" },
      { args: [35], expected: 15, label: "an adult pays the full price" },
      { args: [17], expected: 7, label: "age 17" },
      { args: [6], expected: 7, label: "exactly 6", hidden: true },
      { args: [18], expected: 15, label: "exactly 18", hidden: true },
    ],
    parSeconds: 240,
    pattern: "basics",
    hints: {
      nudge: "Picture the ages on a number line and mark where each price starts: at 6 and at 18. An age that sits exactly on a mark belongs to the group that starts there.",
      blueprint: [
        "Start with an `if` that asks whether `age` is less than 6. Under it, return 0.",
        "Add an `elif` that asks whether `age` is less than 18. It is only reached when the first answer was `False`, so you already know the age is 6 or more. Under it, return 7.",
        "Add an `else:` for everyone left, which is 18 and older. Under it, return 15.",
        "Before you run, check the edges in your head: 5, 6, 17 and 18. Each should land where the price list says.",
      ],
    },
    debrief: {
      summary:
        "With if, elif and else, Python asks the questions from the top and takes the first path whose answer is True, so each later question can rely on the earlier ones having said no. That is why the middle question only had to check the upper edge. Choosing less than or less than or equal to is what put 6 and 18 in the right groups.",
      time: "O(1)",
      space: "O(1)",
      interviewTip:
        "When a rule says under, through or and older, test the exact edge numbers first. A mistake by one looks right on every ordinary input and only shows up at the edge. Programmers call it an off-by-one error.",
    },
    demo: () => {
      const film = new Film();
      const ages = span(0, 20);
      film.add(
        "This function receives an age and hands back a ticket price. Here are the ages from 0 to 20, and the three prices.",
        cells(ages, { label: "age" }),
        text("under 6", ticketPrice(0)),
        text("6 through 17", ticketPrice(6)),
        text("18 and older", ticketPrice(18)),
      );
      for (const price of [0, 7, 15]) {
        const group = ages.filter((age) => ticketPrice(age) === price);
        const lo = group[0];
        const hi = group[group.length - 1];
        const note =
          price === 0
            ? `Ages ${lo} through ${hi} get in free. ${hi} is the oldest free age.`
            : hi < ages[ages.length - 1]
              ? `Ages ${lo} through ${hi} pay ${price}. Both ends belong to this group.`
              : `Ages ${lo} and up pay ${price}. The row stops at ${hi}, but every older age pays ${price} too.`;
        film.add(note, cells(ages, { label: "age", tones: tone(group, "good") }), text("price", price, "good"));
      }
      film.add(
        `The edges are where mistakes hide. A 6-year-old pays ${ticketPrice(6)}, not ${ticketPrice(5)}. An 18-year-old pays ${ticketPrice(18)}, not ${ticketPrice(17)}.`,
        cells(ages, { label: "age", tones: { 5: "dim", 6: "lit", 17: "dim", 18: "lit" } }),
        text("age 6 pays", ticketPrice(6), "good"),
        text("age 18 pays", ticketPrice(18), "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      film.add(
        "Python asks the questions from the top and stops at the first one whose answer is True. Watch four ages go through them.",
        text("first question", "is age under 6?"),
        text("second question", "is age under 18?"),
        text("when both say no", "the else path"),
      );
      for (const age of [4, 6, 17, 18]) {
        const under6 = age < 6;
        const under18 = age < 18;
        const price = ticketPrice(age);
        const note = under6
          ? `Age ${age}. Is it under 6? Yes. Return ${price}. The second question is never asked.`
          : under18
            ? age === 6
              ? `Age 6. Is it under 6? No: 6 is not less than 6. Is it under 18? Yes. Return ${price}.`
              : `Age ${age}. Under 6? No. Under 18? Yes, ${age} is less than 18. Return ${price}.`
            : `Age ${age}. Under 6? No. Under 18? No: ${age} is not less than 18. Every question said False, so the else path returns ${price}.`;
        film.add(
          note,
          text("age", age, "lit"),
          text("under 6?", under6 ? "True" : "False", under6 ? "good" : "hot"),
          text("under 18?", under6 ? "not asked" : under18 ? "True" : "False", under6 ? "dim" : under18 ? "good" : "hot"),
          text("price", price, "good"),
        );
      }
      const ages = span(0, 20);
      const middle = ages.filter((age) => !(age < 6) && age < 18);
      film.add(
        "The second question only checks the upper edge. Any age that reaches it already failed the first question, so it is 6 or more.",
        cells(ages, { label: "age", tones: { ...tone(ages, "dim"), ...tone(middle, "lit") } }),
        text("second question catches", `${middle[0]} through ${middle[middle.length - 1]}`, "lit"),
      );
      return film.frames;
    },
  },

  {
    id: "first-and-last",
    tier: 0,
    table: "first-ball",
    prep: ["lists", "functions", "errors"],
    title: "First and Last",
    blurb: "Pull the first and last items out of a list.",
    fn: "first_and_last",
    starter: `def first_and_last(items):
    # items is a list with at least one value in it.
    # Return a new list: the first item, then the last item.
    pass
`,
    statement: `Square brackets hold several values in a row, in order, separated by commas: \`["red", "green", "blue"]\`. Python calls this a **list**. Each item has a position, called its **index**, and positions count from 0, so the first item is at 0 and the second at 1. To fetch an item, put its position in square brackets after the list's name: if \`colors\` holds that list, \`colors[1]\` is \`"green"\`. Negative positions count back from the end, so \`colors[-2]\` is also \`"green"\`, and position \`-1\` is always the last item. You build a new list the same way you write one: \`[colors[2], colors[0]]\` is \`["blue", "red"]\`.

Your task: make \`first_and_last(items)\` return a new list of two values: the first item of \`items\`, then its last item.

- \`items\` always has at least one value. It may hold numbers or strings.
- If \`items\` has only one value, that value is both the first and the last, so it appears twice.`,
    examples: [
      { call: "first_and_last([5, 12, 9, 30])", result: "[5, 30]" },
      { call: `first_and_last(["cat", "dog", "owl"])`, result: `["cat", "owl"]` },
    ],
    constraints: ["`items` holds 1 to 100 values.", "The values may be numbers or strings."],
    tests: [
      { args: [[5, 12, 9, 30]], expected: [5, 30], label: "a list of four numbers" },
      { args: [["cat", "dog", "owl"]], expected: ["cat", "owl"], label: "a list of strings" },
      { args: [[10, 20]], expected: [10, 20], label: "a list of two" },
      { args: [[7]], expected: [7, 7], label: "a list with one item", hidden: true },
    ],
    parSeconds: 180,
    pattern: "basics",
    hints: {
      nudge: "The first item sits at position 0. For the last one you do not need to know how long the list is: negative positions count back from the end.",
      blueprint: [
        "Fetch the first item: write `items` followed by square brackets with 0 inside.",
        "Fetch the last item the same way, with -1 inside the square brackets.",
        "Put the two inside a new pair of square brackets, first one first, with a comma between them.",
        "Return that new list. With a one-item list both positions reach the same item, so it appears twice, which is what the task asks for.",
      ],
    },
    debrief: {
      summary:
        "A list keeps values in order, and a position in square brackets fetches one of them. Counting from 0 puts the last item at one less than the length, and -1 reaches it without working out the length at all. Square brackets do two jobs in Python: they fetch from a list, and they build a new one.",
      time: "O(1)",
      space: "O(1)",
      interviewTip:
        "When Python stops with an IndexError, read the message: it means you asked for a position the list does not have. Compare the position you used with the length. In a list of 4 items, the last position is 3.",
    },
    demo: () => {
      const film = new Film();
      const ends = <T,>(list: T[]) => [list[0], list[list.length - 1]];
      const items = [5, 12, 9, 30];
      film.add("This function receives a list of values. Here the list holds four numbers.", cells(items, { label: "items" }));
      film.add(
        "It hands back a new list of two values: the first item, then the last item. The ones in between are left out.",
        cells(items, { label: "items", tones: { ...tone(span(1, items.length - 2), "dim"), 0: "good", [items.length - 1]: "good" } }),
        cells(ends(items), { label: "comes out", tones: tone([0, 1], "good") }),
      );
      const others: [(string | number)[], string][] = [
        [["cat", "dog", "owl"].map((w) => `"${w}"`), "A list can hold strings too. Here the answer is cat and owl."],
        [[10, 20], "With two items, the answer holds both of them, in the same order."],
        [[7], "With one item, that item is both the first and the last, so it appears twice in the answer."],
      ];
      for (const [list, note] of others) {
        const last = list.length - 1;
        film.add(
          note,
          cells(list, { label: "items", tones: { ...tone(span(1, last - 1), "dim"), 0: "good", [last]: "good" } }),
          cells(ends(list), { label: "comes out", tones: tone([0, 1], "good") }),
        );
      }
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const items = [5, 12, 9, 30];
      const last = items.length - 1;
      film.add(
        "Every item has a position, called its index, counted from 0. The first item is at 0, the second at 1, and so on.",
        cells(items, { label: "items", index: true }),
      );
      film.add(
        `Square brackets with 0 inside fetch the first item: ${items[0]}.`,
        cells(items, { label: "items", index: true, pointers: { "[0]": 0 }, tones: { 0: "lit" } }),
        text("items[0]", items[0], "lit"),
      );
      film.add(
        `This list has ${items.length} items, so the last one sits at position ${last}, one less than the length. Asking for position ${items.length} would stop the program with an IndexError.`,
        cells(items, { label: "items", index: true, pointers: { [`[${items.length}] is past the end`]: items.length }, tones: { [last]: "lit" } }),
      );
      film.add(
        "Negative positions count back from the end. Position -1 is always the last item, however long the list is.",
        cells(items, { label: "items", index: true, pointers: { "[-1]": last }, tones: { [last]: "lit" } }),
        cells(
          items.map((_, i) => i - items.length),
          { label: "the same positions, counted from the end", tones: { [last]: "lit" } },
        ),
        text("items[-1]", items[last], "lit"),
      );
      film.add(
        "Put the two fetched items inside a new pair of square brackets, first one first. That new list is what comes back.",
        cells(items, { label: "items", index: true, tones: { ...tone(span(1, last - 1), "dim"), 0: "good", [last]: "good" } }),
        cells([items[0], items[last]], { label: "handed back", tones: tone([0, 1], "good") }),
      );
      film.add(
        "With a one-item list, position 0 and position -1 reach the same item, so it comes back twice.",
        cells([7], { label: "items", index: true, pointers: { "[0] and [-1]": 0 }, tones: { 0: "lit" } }),
        cells([7, 7], { label: "handed back", tones: tone([0, 1], "good") }),
      );
      return film.frames;
    },
  },

  {
    id: "count-up",
    tier: 0,
    table: "first-ball",
    prep: ["loops", "lists", "functions"],
    title: "Count Up",
    blurb: "Count from 1 up to n.",
    fn: "count_up",
    starter: `def count_up(n):
    numbers = []  # an empty list, ready to fill
    # Loop over the right range and append each number to numbers.
    return numbers
`,
    statement: `To repeat some lines once for each value in a row of values, Python uses a \`for\` line. \`for x in range(3, 6):\` runs the lines indented under it three times: first with \`x\` holding 3, then 4, then 5. \`range(start, stop)\` hands out whole numbers from \`start\` upward and stops before it reaches \`stop\`, so the stop number itself is never handed out. Repeating lines like this is called a **loop**. To build a list as you go, start with an empty one, \`[]\`, and add to its end with \`append\`: if \`found\` holds a list, \`found.append(9)\` puts 9 at the end of it.

Your task: make \`count_up(n)\` return the list of whole numbers from 1 up to and including \`n\`, in order. When \`n\` is 4, that is \`[1, 2, 3, 4]\`. If \`n\` is 0 there is nothing to count, so return an empty list, \`[]\`.`,
    examples: [
      { call: "count_up(4)", result: "[1, 2, 3, 4]" },
      { call: "count_up(1)", result: "[1]" },
    ],
    constraints: ["`n` is a whole number from 0 to 100."],
    tests: [
      { args: [4], expected: [1, 2, 3, 4], label: "count to 4" },
      { args: [1], expected: [1], label: "count to 1" },
      { args: [7], expected: [1, 2, 3, 4, 5, 6, 7], label: "count to 7" },
      { args: [10], expected: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], label: "count to 10" },
      { args: [0], expected: [], label: "n is 0, nothing to count", hidden: true },
    ],
    parSeconds: 240,
    pattern: "basics",
    hints: {
      nudge: "`range` stops one before its stop number. To include `n` itself, what stop number do you need?",
      blueprint: [
        "Keep the empty list and the return line from the starter. Your loop goes between them.",
        "Write a `for` line that walks a variable through `range`, starting at 1. The stop number must be one more than `n`, because `range` never hands out its stop number. End the line with a colon.",
        "Inside the loop, indented, append the loop variable to `numbers`.",
        "Leave the return line lined up with the `for`, outside the loop, so it runs once after the loop finishes.",
        "Check what happens when `n` is 0: the range is empty, the loop runs zero times, and the empty list comes back.",
      ],
    },
    debrief: {
      summary:
        "A for loop runs the same lines once for each value range hands it, and append grows the list by one item each time around. Because range stops one short of its stop number, counting up to n needs a stop of n plus 1. When n is 0 the range is empty, the loop never runs, and the empty list comes back with no special case.",
      time: "O(n)",
      space: "O(n)",
      interviewTip:
        "Loops are where most off-by-one mistakes live. After writing one, check three things: the first value, the last value, and what happens when there is nothing to loop over.",
    },
    demo: () => {
      const film = new Film();
      film.add("This function receives a number n and hands back a list that counts from 1 up to n.", text("n", 4), cells(span(1, 4), { label: "comes out" }));
      film.add("n itself is included. When n is 4, the last item is 4.", text("n", 4), cells(span(1, 4), { label: "comes out", tones: { 3: "good" } }));
      for (const [n, note] of [
        [1, "When n is 1, the list holds one number."],
        [7, "When n is 7, there are seven numbers, in order."],
      ] as [number, string][]) {
        film.add(note, text("n", n), cells(span(1, n), { label: "comes out", tones: tone(span(0, n - 1), "good") }));
      }
      film.add("When n is 0 there is nothing to count, so the answer is an empty list.", text("n", 0), text("comes out", "[] (an empty list)", "good"));
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const n = 4;
      const handed = span(1, n);
      const label = `range(1, ${n + 1}) hands out`;
      film.add(
        `Start with an empty list. A range from 1 with a stop of ${n + 1} hands out ${handed.slice(0, -1).join(", ")} and ${n}, and stops before ${n + 1}.`,
        cells(handed, { label }),
        text("stop", `${n + 1}, never handed out`, "dim"),
        cells([], { label: "numbers" }),
      );
      const ordinal = ["First", "Second", "Third", "Fourth", "Fifth"];
      const numbers: number[] = [];
      handed.forEach((value, k) => {
        numbers.push(value);
        film.add(
          `${ordinal[k]} time around the loop, the variable holds ${value}. Append puts it on the end of the list.`,
          cells(handed, { label, pointers: { x: k }, tones: { ...tone(span(0, k - 1), "dim"), [k]: "lit" } }),
          cells(numbers, { label: "numbers", tones: { [numbers.length - 1]: "lit" } }),
        );
      });
      film.add(
        "Range has nothing left to hand out, so the loop ends. The line after the loop returns the list.",
        cells(handed, { label, tones: tone(span(0, n - 1), "dim") }),
        cells(numbers, { label: "handed back", tones: tone(span(0, n - 1), "good") }),
      );
      film.add(
        `With a stop of ${n} instead of ${n + 1}, the loop would end after ${n - 1}, and the answer would be one number short.`,
        cells(span(1, n - 1), { label: `range(1, ${n}) hands out`, tones: tone(span(0, n - 2), "hot") }),
        text("missing", n, "hot"),
      );
      film.add(
        "When n is 0 the range is empty. The loop runs zero times, and the empty list comes back as it started.",
        text("range(1, 1) hands out", "nothing"),
        text("handed back", "[]", "good"),
      );
      return film.frames;
    },
  },

  {
    id: "add-them-up",
    tier: 0,
    table: "first-ball",
    prep: ["loops", "lists", "variables"],
    title: "Add Them Up",
    blurb: "Find the total of a list of numbers.",
    fn: "add_them_up",
    starter: `def add_them_up(numbers):
    total = 0
    # Visit each number in the list and add it to total.
    # After the loop, return total.
    pass
`,
    statement: `A \`for\` line can also visit the items of a list directly: \`for price in prices:\` runs its lines once per item, with \`price\` holding each item in turn. A variable can be updated from its own old value. \`count = count + 1\` works out the right side first, using what \`count\` holds now, and then stores the result back in \`count\`. Put a line like that inside a loop and you get a **running total**: a value that starts somewhere and changes a little on every visit. Python also accepts the shorter \`count += 1\` for the same thing.

Your task: make \`add_them_up(numbers)\` return the total of all the numbers in the list. The numbers may be negative. An empty list has a total of \`0\`.`,
    examples: [
      { call: "add_them_up([3, 5, 2])", result: "10" },
      { call: "add_them_up([-4, 9, -1])", result: "4", why: "Negative numbers pull the total down: -4 + 9 + -1 is 4." },
    ],
    constraints: ["`numbers` holds 0 to 100 whole numbers.", "Each number is from -1,000 to 1,000."],
    tests: [
      { args: [[3, 5, 2]], expected: 10, label: "three numbers" },
      { args: [[10, 20, 30, 40]], expected: 100, label: "four numbers" },
      { args: [[-4, 9, -1]], expected: 4, label: "negative numbers" },
      { args: [[7]], expected: 7, label: "a list with one number" },
      { args: [[]], expected: 0, label: "an empty list", hidden: true },
    ],
    parSeconds: 240,
    pattern: "basics",
    hints: {
      nudge: "`total` starts at 0. Each time the loop visits a number, what should `total` become?",
      blueprint: [
        "Delete the `pass` line and keep `total = 0`. It is the total before any number has been seen.",
        "Write a `for` line that visits each item of `numbers` in turn, with a variable holding the current one.",
        "Inside the loop, set `total` to its old value plus the current number.",
        "After the loop, lined up with the `for` and not inside it, return `total`. A return inside the loop would stop after the first number.",
        "Check the empty list in your head: the loop never runs, and `total` is still 0.",
      ],
    },
    debrief: {
      summary:
        "A running total starts at a value that changes nothing, 0 for adding, and the loop folds each item into it one at a time. That same shape counts things, finds the largest item and builds results in many of the levels ahead. Python's built-in sum() runs this loop for you.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "Watch where your return sits. Indented inside the loop, it hands back after the first item; lined up with the for, it waits until every item has been visited. In Python, indentation is part of what the code means.",
    },
    demo: () => {
      const film = new Film();
      const lists: [number[], string][] = [
        [[3, 5, 2], "This function receives a list of numbers and hands back one number: their total."],
        [[10, 20, 30, 40], "Every number in the list counts once: 10, 20, 30 and 40 make 100."],
        [[-4, 9, -1], "Negative numbers pull the total down."],
        [[7], "A list with one number adds up to that number."],
      ];
      for (const [nums, note] of lists) {
        const total = nums.reduce((s, x) => s + x, 0);
        film.add(note, cells(nums, { label: "numbers", tones: tone(span(0, nums.length - 1), "good") }), text("comes out", total, "good"));
      }
      film.add("An empty list has nothing to add, so its total is 0.", text("numbers", "[] (an empty list)"), text("comes out", 0, "good"));
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nums = [3, 5, 2];
      film.add("Before the loop, total holds 0. Nothing has been added yet.", cells(nums, { label: "numbers" }), text("total", 0, "cool"));
      let total = 0;
      nums.forEach((x, k) => {
        const old = total;
        total += x;
        film.add(
          `The loop visits ${x}. The new total is the old total, ${old}, plus ${x}, which is ${total}.`,
          cells(nums, { label: "numbers", pointers: { now: k }, tones: { ...tone(span(0, k - 1), "dim"), [k]: "lit" } }),
          text("old total", old, "dim"),
          text("total", total, "lit"),
        );
      });
      film.add(
        `Every number has been visited, so the loop ends. The line after the loop returns the total: ${total}.`,
        cells(nums, { label: "numbers", tones: tone(span(0, nums.length - 1), "dim") }),
        text("handed back", total, "good"),
      );
      film.add(
        `If the return were indented inside the loop, it would hand back the total after the first visit, ${nums[0]}, and stop there.`,
        cells(nums, { label: "numbers", tones: { 0: "hot" } }),
        text("handed back too early", nums[0], "hot"),
      );
      film.add("With an empty list the loop never runs. total is still 0, which is the right answer.", text("numbers", "[]"), text("handed back", 0, "good"));
      return film.frames;
    },
  },

  {
    id: "count-letter",
    tier: 0,
    table: "first-ball",
    prep: ["loops", "conditionals", "strings"],
    title: "Count a Letter",
    blurb: "Count how often a letter shows up in a word.",
    fn: "count_letter",
    starter: `def count_letter(word, letter):
    # Return how many times letter appears in word.
    count = 0
    pass
`,
    statement: `A \`for\` loop can walk through a string too, one character at a time: \`for ch in "moon":\` runs its lines four times, with \`ch\` holding \`"m"\`, \`"o"\`, \`"o"\` and then \`"n"\`. An \`if\` can sit inside a loop, indented one step further, and its lines run only on the visits where its question is \`True\`. Together they let you count: keep a variable that starts at 0 and goes up by 1 only when something you are looking for turns up. That variable is called a **counter**. For example, in a loop over test scores, an \`if score >= 50:\` with an indented \`passed = passed + 1\` under it counts the passing scores.

Your task: make \`count_letter(word, letter)\` return how many times \`letter\` appears in \`word\`.

- \`letter\` is always a single character.
- Capital and small letters are different characters, so \`"A"\` does not count as \`"a"\`.
- If the letter does not appear, or \`word\` is empty, return \`0\`.`,
    examples: [
      { call: `count_letter("banana", "a")`, result: "3" },
      { call: `count_letter("sky", "e")`, result: "0", why: "There is no e in sky." },
    ],
    constraints: ["`word` has 0 to 100 characters.", "`letter` is exactly one character."],
    tests: [
      { args: ["banana", "a"], expected: 3, label: "a letter that appears three times" },
      { args: ["kitten", "t"], expected: 2, label: "two in a row" },
      { args: ["sky", "e"], expected: 0, label: "a letter that is not there" },
      { args: ["Anna", "a"], expected: 1, label: "a capital is a different letter", hidden: true },
      { args: ["", "e"], expected: 0, label: "an empty word", hidden: true },
    ],
    parSeconds: 300,
    pattern: "basics",
    hints: {
      nudge: "This is the running total from the last level with one change: the counter should go up only on some visits. What question decides whether a character counts?",
      blueprint: [
        "Delete the `pass` line. Keep `count = 0`; it is your counter.",
        "Write a `for` line that walks through `word`, so a variable holds each character in turn.",
        "Inside the loop, write an `if` that asks whether that character equals `letter`. Use two equals signs.",
        "Under the `if`, indented one step further, add 1 to `count`.",
        "After the loop, outside it, return `count`. An empty word or a missing letter leaves it at 0, which is correct.",
      ],
    },
    debrief: {
      summary:
        "A loop with an if inside visits everything but acts only on the items that pass the question, and a counter records how many did. You have now used every idea on this table at once: a function, parameters, a comparison, a choice, a loop and a variable that changes as it goes. Strings have a built-in count() method for this exact job, but the loop shape answers questions no built-in covers.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "These are the pieces every level on the main table is built from. When a new problem looks big, look for the loop, the question asked inside it, and what gets updated when the answer is yes.",
    },
    demo: () => {
      const film = new Film();
      film.add(
        "This function receives a word and a single letter, and hands back how many times that letter appears in the word.",
        chars("banana", { label: "word" }),
        text("letter", `"a"`),
      );
      const cases: [string, string, string][] = [
        ["banana", "a", "The letter a appears three times in banana."],
        ["kitten", "t", "In kitten, t appears twice, side by side."],
        ["sky", "e", "If the letter is not in the word at all, the answer is 0."],
        ["Anna", "a", "Capital and small letters are different characters. In Anna a small a appears once. The capital A at the start does not count."],
      ];
      for (const [word, letter, note] of cases) {
        const hits = matches(word, letter);
        // The same letter in the other case: it looks close, but it does not count.
        const near = letter === letter.toUpperCase() ? [] : matches(word, letter.toUpperCase());
        film.add(
          note,
          chars(word, { label: "word", tones: { ...tone(near, "hot"), ...tone(hits, "good") } }),
          text("letter", `"${letter}"`),
          text("comes out", hits.length, "good"),
        );
      }
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const word = "banana";
      const letter = "a";
      film.add(
        "The counter starts at 0. The loop will visit each character of the word, one at a time.",
        chars(word, { label: "word" }),
        text("letter", `"${letter}"`),
        text("count", 0, "cool"),
      );
      let count = 0;
      const found: number[] = [];
      [...word].forEach((ch, k) => {
        const hit = ch === letter;
        if (hit) {
          count++;
          found.push(k);
        }
        film.add(
          hit
            ? `Visit ${k + 1}: ${ch}. It equals the letter, so the line under the if runs and the count goes up to ${count}.`
            : `Visit ${k + 1}: ${ch}. It is not the letter, so the if skips its line. The count stays at ${count}.`,
          chars(word, {
            label: "word",
            pointers: { ch: k },
            tones: { ...tone(span(0, k - 1), "dim"), ...tone(found, "good"), [k]: hit ? "good" : "lit" },
          }),
          text("letter", `"${letter}"`),
          text("count", count, hit ? "good" : "cool"),
        );
      });
      film.add(
        `Every character has been visited. The line after the loop returns the count: ${count}.`,
        chars(word, { label: "word", tones: { ...tone(span(0, word.length - 1), "dim"), ...tone(found, "good") } }),
        text("handed back", count, "good"),
      );
      return film.frames;
    },
  },
];
