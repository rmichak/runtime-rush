import type { Level } from "../types";
import { Film, cells, chain, chars, dict, span, text, tone, tree, type Tone } from "@/lib/viz";

/**
 * Side table: design a data structure. Every level here asks for a class, not a
 * function. The tests build one object and call its methods in order.
 */

/** Small counts spelled out, the way the captions read best. */
const spell = (n: number): string => ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] ?? String(n);

/** What a call gave back, written the way Python prints it. */
const shown = (value: number | boolean | null | undefined): string =>
  value === null || value === undefined ? "None" : typeof value === "boolean" ? (value ? "True" : "False") : String(value);

/**
 * A prefix tree drawn as a binary tree. The letters under a node go in
 * alphabetical order, the first as the left child and the second as the right,
 * so the words in a film must never put more than two letters under one node.
 * `partial` is a word being inserted right now: its nodes exist but its end is not marked yet.
 */
function drawTrie(words: string[], partial = "") {
  interface Node {
    path: string;
    kids: Map<string, Node>;
    end: boolean;
  }
  const root: Node = { path: "", kids: new Map(), end: false };
  for (const [word, marks] of [...words.map((w) => [w, true] as const), [partial, false] as const]) {
    let node = root;
    for (const letter of word) {
      let next = node.kids.get(letter);
      if (!next) {
        next = { path: node.path + letter, kids: new Map(), end: false };
        node.kids.set(letter, next);
      }
      node = next;
    }
    if (marks) node.end = true;
  }
  const values: (string | null)[] = ["*"];
  const index = new Map<string, number>([["", 0]]);
  const ends: number[] = [];
  const queue: Node[] = [root];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    const kids = [...node.kids.keys()].sort().map((letter) => node.kids.get(letter)!);
    if (kids.length > 2) throw new Error(`more than two letters under "${node.path}"`);
    for (const kid of [kids[0], kids[1]]) {
      if (!kid) {
        values.push(null);
        continue;
      }
      index.set(kid.path, values.length);
      if (kid.end) ends.push(values.length);
      values.push(kid.path[kid.path.length - 1]);
      queue.push(kid);
    }
  }
  while (values[values.length - 1] === null) values.pop();
  /** Index of the node for each beginning of `word`, one per letter. */
  const path = (word: string) => [...word].map((_, i) => index.get(word.slice(0, i + 1)) ?? -1).filter((i) => i >= 0);
  return { values, ends, path };
}

/** A float the way Python prints it: 4.0, 6.5. */
const pyFloat = (x: number): string => (Number.isInteger(x) ? x.toFixed(1) : String(x));

/** "once", "twice", "three times". */
const times = (n: number): string => (n === 1 ? "once" : n === 2 ? "twice" : `${spell(n)} times`);

/** A binary heap kept in a list, the way Python's heapq keeps one. `before(a, b)` is true when a belongs nearer the top. */
class HeapModel {
  items: number[] = [];
  constructor(private readonly before: (a: number, b: number) => boolean) {}

  get size(): number {
    return this.items.length;
  }

  get top(): number {
    return this.items[0];
  }

  push(x: number) {
    const a = this.items;
    a.push(x);
    for (let i = a.length - 1; i > 0; ) {
      const parent = (i - 1) >> 1;
      if (!this.before(a[i], a[parent])) break;
      [a[i], a[parent]] = [a[parent], a[i]];
      i = parent;
    }
  }

  pop(): number {
    const a = this.items;
    const top = a[0];
    const last = a.pop()!;
    if (a.length === 0) return top;
    a[0] = last;
    for (let i = 0; ; ) {
      let best = i;
      for (const child of [2 * i + 1, 2 * i + 2]) if (child < a.length && this.before(a[child], a[best])) best = child;
      if (best === i) break;
      [a[i], a[best]] = [a[best], a[i]];
      i = best;
    }
    return top;
  }
}

/** A cache that throws out the key with the fewest uses, oldest use first among ties. Drives the films. */
class LfuModel {
  data = new Map<number, { value: number; uses: number }>();
  /** use count -> keys with that count, oldest use first */
  groups = new Map<number, number[]>();
  fewest = 0;
  constructor(readonly capacity: number) {}

  private join(uses: number, key: number) {
    if (!this.groups.has(uses)) this.groups.set(uses, []);
    this.groups.get(uses)!.push(key);
  }

  private use(key: number) {
    const entry = this.data.get(key)!;
    const group = this.groups.get(entry.uses)!;
    group.splice(group.indexOf(key), 1);
    if (group.length === 0) {
      this.groups.delete(entry.uses);
      if (this.fewest === entry.uses) this.fewest++;
    }
    entry.uses++;
    this.join(entry.uses, key);
  }

  get(key: number): number {
    if (!this.data.has(key)) return -1;
    this.use(key);
    return this.data.get(key)!.value;
  }

  /** Stores the pair and returns the key thrown out to make room, if any. */
  put(key: number, value: number): number | null {
    if (this.capacity === 0) return null;
    if (this.data.has(key)) {
      this.data.get(key)!.value = value;
      this.use(key);
      return null;
    }
    let thrown: number | null = null;
    if (this.data.size === this.capacity) {
      const group = this.groups.get(this.fewest)!;
      thrown = group.shift()!;
      if (group.length === 0) this.groups.delete(this.fewest);
      this.data.delete(thrown);
    }
    this.data.set(key, { value, uses: 1 });
    this.join(1, key);
    this.fewest = 1;
    return thrown;
  }

  uses(key: number): number {
    return this.data.get(key)?.uses ?? 0;
  }

  /** The stored pairs, smallest key first, for a dictionary picture. */
  entries(show: (key: number, value: number, uses: number) => string | number = (_, value) => value): [number, string | number][] {
    return [...this.data.keys()].sort((a, b) => a - b).map((k) => [k, show(k, this.data.get(k)!.value, this.data.get(k)!.uses)]);
  }
}

/** A cache that throws out the key used longest ago. Small and slow on purpose: it only drives the films. */
class LruModel {
  /** Keys in order of use, oldest first. */
  order: number[] = [];
  data = new Map<number, number>();
  constructor(readonly capacity: number) {}

  private use(key: number) {
    this.order = this.order.filter((k) => k !== key);
    this.order.push(key);
  }

  get(key: number): number {
    if (!this.data.has(key)) return -1;
    this.use(key);
    return this.data.get(key)!;
  }

  /** Stores the pair and returns the key thrown out to make room, if any. */
  put(key: number, value: number): number | null {
    let thrown: number | null = null;
    if (!this.data.has(key) && this.data.size === this.capacity) {
      thrown = this.order.shift()!;
      this.data.delete(thrown);
    }
    this.data.set(key, value);
    this.use(key);
    return thrown;
  }

  /** The stored pairs, smallest key first, for a dictionary picture. */
  entries(show: (key: number, value: number) => string | number = (_, value) => value): [number, string | number][] {
    return [...this.data.keys()].sort((a, b) => a - b).map((k) => [k, show(k, this.data.get(k)!)]);
  }
}

export const design: Level[] = [
  {
    id: "min-stack",
    tier: 2,
    table: "design",
    io: { call: "ops" },
    prep: ["classes", "stacks", "big-o"],
    title: "Min Stack",
    blurb: "A stack that can name its smallest item at any moment.",
    fn: "MinStack",
    starter: `class MinStack:
    def __init__(self):
        # Set up whatever you need to hold the items.
        pass

    def push(self, x):
        # Put x on top of the stack. Return nothing.
        pass

    def pop(self):
        # Remove the top item. Return nothing.
        pass

    def top(self):
        # Return the top item without removing it.
        pass

    def get_min(self):
        # Return the smallest item in the stack.
        pass
`,
    statement: `Write a class \`MinStack\` that works like a stack and can also report its smallest item. It has four methods:

- \`push(x)\` puts the number \`x\` on top of the stack. It returns nothing.
- \`pop()\` removes the top item. It returns nothing.
- \`top()\` returns the top item without removing it.
- \`get_min()\` returns the smallest item currently in the stack, wherever it sits.

\`pop\`, \`top\` and \`get_min\` are only called when the stack holds at least one item, so you never have to handle an empty stack. The same number can be pushed more than once, and each copy counts as its own item.

**Every method must be fast however many items are stored.** A hidden test pushes tens of thousands of numbers and then asks for the smallest one again and again as the stack shrinks.

Each test makes one \`MinStack()\` and calls its methods in the order shown. It passes when every call returns what it should. Calls that return nothing give back \`None\`, so the expected list has \`None\` for the constructor, for \`push\` and for \`pop\`.`,
    examples: [
      { call: "s = MinStack(); s.push(6); s.push(2); s.push(9); s.get_min()", result: "2", why: "9 is on top, but the smallest item is the 2 below it." },
      {
        call: "s = MinStack(); s.push(6); s.push(2); s.push(9); s.pop(); s.pop(); s.get_min()",
        result: "6",
        why: "The two pops remove 9 and then 2, which leaves only 6.",
      },
      { call: "s = MinStack(); s.push(3); s.push(3); s.pop(); s.get_min()", result: "3", why: "Two 3s went on and one came off. The other 3 is still there." },
    ],
    constraints: [
      "-1,000,000,000 <= x <= 1,000,000,000",
      "Up to 150,000 calls in one test",
      "pop, top and get_min are only called when the stack is not empty",
    ],
    tests: [
      {
        args: [["MinStack", "push", "push", "push", "get_min", "top"], [[], [6], [2], [9], [], []]],
        expected: [null, null, null, null, 2, 9],
        label: "the smallest item is not on top",
      },
      {
        args: [["MinStack", "push", "push", "push", "pop", "pop", "get_min", "top"], [[], [6], [2], [9], [], [], [], []]],
        expected: [null, null, null, null, null, null, 6, 6],
        label: "the smallest leaves and the next takes over",
      },
      {
        args: [["MinStack", "push", "push", "push", "pop", "get_min"], [[], [5], [3], [3], [], []]],
        expected: [null, null, null, null, null, 3],
        label: "the smallest value pushed twice",
      },
      {
        args: [["MinStack", "push", "push", "push", "get_min", "pop", "get_min", "top"], [[], [-2], [0], [-7], [], [], [], []]],
        expected: [null, null, null, null, -7, null, -2, 0],
        label: "negative numbers",
        hidden: true,
      },
      {
        args: [["MinStack", "push", "top", "get_min"], [[], [42], [], []]],
        expected: [null, null, 42, 42],
        label: "a single item",
        hidden: true,
      },
      {
        args: [
          ["MinStack", "push", "push", "pop", "push", "get_min", "push", "get_min", "pop", "get_min", "top"],
          [[], [4], [1], [], [8], [], [0], [], [], [], []],
        ],
        expected: [null, null, null, null, null, 4, null, 0, null, 4, 8],
        label: "pushes after pops",
        hidden: true,
      },
      {
        args: [
          ["MinStack", "push", "push", "push", "push", "push", "pop", "pop", "get_min", "pop", "get_min", "top"],
          [[], [7], [7], [3], [7], [3], [], [], [], [], [], []],
        ],
        expected: [null, null, null, null, null, null, null, null, 3, null, 7, 7],
        label: "the same values over and over",
        hidden: true,
      },
      {
        // 36,000 pushes in falling order, so the smallest item is always the top one,
        // and then every pop takes the current smallest away.
        argsPy: "(lambda n: (['MinStack'] + ['push'] * n + ['get_min', 'top', 'pop'] * n, [[]] + [[n - 1 - i] for i in range(n)] + [[]] * (3 * n)))(36000)",
        expectedPy: "(lambda n: [None] * (n + 1) + [x for k in range(n) for x in (k, k, None)])(36000)",
        label: "36,000 items, the smallest leaves on every pop",
        hidden: true,
      },
    ],
    parSeconds: 360,
    pattern: "design",
    hints: {
      nudge:
        "When the top item leaves, the smallest goes back to whatever it was before that item arrived. Could you keep that earlier answer around instead of working it out again?",
      blueprint: [
        "Keep one list of pairs. Each pair holds a pushed value and the smallest value in the stack at the moment it was pushed, counting itself.",
        "On push, the new pair's smallest is the smaller of the new value and the smallest stored in the current top pair. On an empty stack it is the value itself.",
        "pop removes the top pair. The pair below it already holds the right smallest value for the stack that is left.",
        "top returns the value from the top pair, and get_min returns the smallest from the top pair.",
        "Every method looks only at the end of the list, so each one takes the same time at any size.",
      ],
    },
    debrief: {
      summary:
        "A stack only changes at the top, and the smallest item depends only on what is at or below the top. So if every item records the smallest value at its own height when it goes on, popping it brings back the earlier answer with no work. Searching the whole stack on each get_min gives the right answer but costs time in proportion to the stack's height on every call.",
      time: "O(1) per call",
      space: "O(n)",
      interviewTip:
        "Bring up repeated minimums yourself. A common version keeps a second stack of minimums and pushes to it only when a value is strictly smaller; popping one of two equal minimums then breaks it. Pushing on ties, or storing a minimum beside every item, avoids that, and interviewers like to test exactly this case.",
    },
    demo: () => {
      const film = new Film();
      const label = "the stack (top on the right)";
      const stack: number[] = [];
      film.add(
        "A min stack is an ordinary stack with one extra question you can ask at any time: what is the smallest item in here right now?",
        cells(stack, { label }),
        text("call", "MinStack()"),
        text("returns", "None"),
      );
      const session: (number | "pop" | "top" | "get_min")[] = [5, 3, 7, "get_min", "top", "pop", "pop", "get_min"];
      let lastMin: number | null = null;
      for (const call of session) {
        const at = stack.length - 1;
        if (typeof call === "number") {
          stack.push(call);
          film.add(`push(${call}) puts ${call} on top of the stack. It returns nothing.`, cells(stack, { label, tones: { [stack.length - 1]: "lit" } }), text("call", `push(${call})`), text("returns", "None"));
        } else if (call === "pop") {
          const gone = stack.pop();
          film.add(`pop() removes the top item, ${gone}. It returns nothing.`, cells(stack, { label }), text("call", "pop()"), text("returns", "None"));
        } else if (call === "top") {
          film.add(`top() returns the item on top, ${stack[at]}, and leaves it where it is.`, cells(stack, { label, tones: { [at]: "lit" } }), text("call", "top()"), text("returns", stack[at], "lit"));
        } else {
          const smallest = Math.min(...stack);
          const where = stack.indexOf(smallest);
          const note =
            lastMin === null
              ? `get_min() returns ${smallest}, the smallest item, even though ${stack[at]} is the one on top.`
              : smallest === lastMin
                ? `get_min() still returns ${smallest}.`
                : `get_min() now returns ${smallest}. The ${lastMin} left with a pop, so the smallest is ${smallest} again.`;
          film.add(note, cells(stack, { label, tones: { [where]: "good" } }), text("call", "get_min()"), text("returns", smallest, "good"));
          lastMin = smallest;
        }
      }
      film.add(
        "Every one of these calls has to stay fast when the stack holds 100,000 items, and that includes get_min().",
        cells(stack, { label }),
        text("rule", "every method fast at any size"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const values: number[] = [];
      const mins: number[] = [];
      const valuesLabel = "values (top on the right)";
      const minsLabel = "smallest so far, at each height";
      const rows = (valueTones: Record<number, Tone> = {}, minTones: Record<number, Tone> = {}) => [
        cells(values, { label: valuesLabel, tones: valueTones }),
        cells(mins, { label: minsLabel, tones: minTones }),
      ];
      film.add(
        "Next to every item, store one more number: the smallest value from the bottom of the stack up to that item. The two rows grow and shrink together.",
        ...rows(),
      );
      const session: (number | "pop" | "top" | "get_min")[] = [5, 3, 7, 3, "get_min", "pop", "get_min", "pop", "pop", "get_min"];
      let pops = 0;
      for (const call of session) {
        const at = values.length - 1;
        if (typeof call === "number") {
          const below = at >= 0 ? mins[at] : null;
          const smallest = below === null || call < below ? call : below;
          values.push(call);
          mins.push(smallest);
          const note =
            below === null
              ? `push(${call}). The stack was empty, so the smallest so far is ${call} itself.`
              : call < below
                ? `push(${call}). The smallest so far below it is ${below}. ${call} is smaller, so write ${call} beside it.`
                : call === below
                  ? `push(${call}). The smallest so far below it is also ${below}, so write ${below}. Each item keeps its own copy, so a repeated value causes no trouble.`
                  : `push(${call}). The smallest so far below it is ${below}. ${call} is bigger, so copy ${below} beside it.`;
          film.add(note, ...rows({ [at + 1]: "lit" }, { [at + 1]: "lit" }), text("returns", "None"));
        } else if (call === "pop") {
          values.pop();
          mins.pop();
          pops++;
          film.add(
            pops === 1
              ? `pop() removes the top of both rows together. The numbers below were written before that item arrived, so they are still right. The smallest is now ${mins[mins.length - 1]}.`
              : `pop() removes the top of both rows. The smallest is now ${mins[mins.length - 1]}.`,
            ...rows({}, values.length ? { [values.length - 1]: "cool" } : {}),
            text("returns", "None"),
          );
        } else if (call === "top") {
          film.add(`top() reads the top of the first row: ${values[at]}.`, ...rows({ [at]: "lit" }), text("returns", values[at], "lit"));
        } else {
          film.add(
            `get_min() reads the top of the second row: ${mins[at]}. One look, with no search through the stack.`,
            ...rows({}, { [at]: "good" }),
            text("returns", mins[at], "good"),
          );
        }
      }
      film.add(
        "Each call touched only the top of the two rows. That is why every method takes the same time however tall the stack grows.",
        ...rows(),
      );
      return film.frames;
    },
  },

  {
    id: "queue-from-stacks",
    tier: 2,
    table: "design",
    io: { call: "ops" },
    prep: ["classes", "stacks", "queues", "big-o"],
    title: "Queue From Stacks",
    blurb: "Serve items in the order they arrived, using nothing but two stacks.",
    fn: "StackQueue",
    starter: `class StackQueue:
    def __init__(self):
        # Set up two lists. Use each one only as a stack.
        pass

    def push(self, x):
        # Add x at the back of the queue. Return nothing.
        pass

    def pop(self):
        # Remove the item at the front and return it.
        pass

    def peek(self):
        # Return the item at the front without removing it.
        pass

    def empty(self):
        # Return True if the queue holds no items, otherwise False.
        pass
`,
    statement: `Write a class \`StackQueue\` that behaves like a queue: items leave in the same order they arrived. It has four methods:

- \`push(x)\` adds \`x\` at the back. It returns nothing.
- \`pop()\` removes the item at the front and returns it.
- \`peek()\` returns the item at the front without removing it.
- \`empty()\` returns \`True\` if the queue holds no items, and \`False\` otherwise.

**The rule of this exercise:** store the items in two Python lists and use each list only as a stack. You may add with \`append\`, remove with \`pop()\` from the end, look at the last item, and check whether a list is empty. No \`pop(0)\`, no \`insert\`, no slicing, no \`collections.deque\`. The tests cannot see how you store things, so this rule is on your honor, the same as it would be in an interview.

\`pop\` and \`peek\` are only called when the queue holds at least one item.

Calls must stay fast however long the queue gets. A hidden test keeps thousands of items waiting while it pushes, pops and peeks.

Each test makes one \`StackQueue()\` and calls its methods in the order shown, comparing what each call returns. Calls that return nothing give back \`None\`.`,
    examples: [
      { call: "q = StackQueue(); q.push(5); q.push(8); q.pop()", result: "5", why: "5 arrived first, so it leaves first." },
      { call: "q = StackQueue(); q.push(5); q.push(8); q.pop(); q.peek()", result: "8", why: "With 5 gone, 8 is at the front. peek does not remove it." },
      { call: "q = StackQueue(); q.empty()", result: "True" },
    ],
    constraints: [
      "-1,000,000,000 <= x <= 1,000,000,000",
      "Up to 35,000 calls in one test",
      "pop and peek are only called when the queue is not empty",
      "Return real booleans from empty(): True or False.",
    ],
    tests: [
      {
        args: [["StackQueue", "push", "push", "push", "pop", "peek", "pop"], [[], [5], [8], [1], [], [], []]],
        expected: [null, null, null, null, 5, 8, 8],
        label: "first in, first out",
      },
      {
        args: [["StackQueue", "empty", "push", "empty", "pop", "empty"], [[], [], [3], [], [], []]],
        expected: [null, true, null, false, 3, true],
        label: "empty before and after",
      },
      {
        args: [
          ["StackQueue", "push", "push", "pop", "push", "push", "pop", "pop", "push", "pop", "pop", "empty"],
          [[], [1], [2], [], [3], [4], [], [], [5], [], [], []],
        ],
        expected: [null, null, null, 1, null, null, 2, 3, null, 4, 5, true],
        label: "new items arrive between removals",
        hidden: true,
      },
      {
        args: [["StackQueue", "push", "peek", "peek", "pop", "empty"], [[], [9], [], [], [], []]],
        expected: [null, null, 9, 9, 9, true],
        label: "looking without removing",
        hidden: true,
      },
      {
        args: [["StackQueue", "push", "push", "push", "pop", "pop", "peek"], [[], [-1], [-1], [0], [], [], []]],
        expected: [null, null, null, null, -1, -1, 0],
        label: "repeated and negative values",
        hidden: true,
      },
      {
        args: [
          ["StackQueue", "push", "pop", "empty", "push", "push", "pop", "push", "peek", "pop", "pop", "empty"],
          [[], [1], [], [], [2], [3], [], [4], [], [], [], []],
        ],
        expected: [null, null, 1, true, null, null, 2, null, 3, 3, 4, true],
        label: "emptied and filled again",
        hidden: true,
      },
      {
        // 8,000 items wait in line. Then, 8,000 times: one leaves, one joins, and the new front is checked.
        argsPy:
          "(lambda n, m: (['StackQueue'] + ['push'] * n + ['pop', 'push', 'peek'] * m, [[]] + [[i] for i in range(n)] + [a for i in range(m) for a in ([], [n + i], [])]))(8000, 8000)",
        expectedPy: "(lambda n, m: [None] * (n + 1) + [x for i in range(m) for x in (i, None, i + 1)])(8000, 8000)",
        label: "a long line with steady traffic",
        hidden: true,
      },
    ],
    parSeconds: 360,
    pattern: "design",
    hints: {
      nudge:
        "A stack hands back the newest item, and a queue wants the oldest. What happens to the order of a pile when you move it, one item at a time, onto a second pile?",
      blueprint: [
        "Keep two lists: an inbox and an outbox. Every push appends to the inbox.",
        "For pop or peek, look at the outbox first. If it has items, its last item is the front of the queue.",
        "Only when the outbox is empty, move every item across: pop from the end of the inbox and append to the outbox until the inbox is empty. That reverses them, so the oldest item ends up last in the outbox.",
        "pop removes and returns the outbox's last item. peek returns it without removing it.",
        "empty is True only when both lists are empty.",
      ],
    },
    debrief: {
      summary:
        "Moving a pile onto another pile reverses it, so the oldest item ends up on top of the outbox. The outbox is refilled only when it runs dry, because refilling early would put newer items ahead of older ones. Each item crosses from inbox to outbox at most once, so even though one pop can move many items, a run of n calls does O(n) work in total.",
      time: "O(1) per call on average; one pop can take O(n)",
      space: "O(n)",
      interviewTip:
        "Use the word amortized and explain it: one pop may move many items, but each item is moved only once in its life, so the cost spreads evenly over the calls. Be ready for the follow-up question of why you do not pour the items back after each pop.",
    },
    demo: () => {
      const film = new Film();
      const label = "the queue (front on the left)";
      const line: number[] = [];
      film.add(
        "A queue is a line. Items join at the back and leave from the front, so the first one in is the first one out.",
        cells(line, { label }),
        text("call", "StackQueue()"),
        text("returns", "None"),
      );
      const session: (number | "pop" | "peek" | "empty")[] = [4, 7, 2, "pop", "peek", 9, "pop", "empty"];
      for (const call of session) {
        if (typeof call === "number") {
          line.push(call);
          film.add(
            line.length === 1 ? `push(${call}). ${call} joins the empty line. It returns nothing.` : `push(${call}). ${call} joins at the back, behind ${line[line.length - 2]}.`,
            cells(line, { label, tones: { [line.length - 1]: "lit" } }),
            text("call", `push(${call})`),
            text("returns", "None"),
          );
        } else if (call === "pop") {
          const front = line.shift()!;
          film.add(
            `pop() removes the item at the front and returns it: ${front}. It has waited longest, so it leaves first.`,
            cells(line, { label }),
            text("call", "pop()"),
            text("returns", front, "good"),
          );
        } else if (call === "peek") {
          film.add(`peek() returns the front item, ${line[0]}, and leaves it in the line.`, cells(line, { label, tones: { 0: "lit" } }), text("call", "peek()"), text("returns", line[0], "lit"));
        } else {
          const none = line.length === 0;
          film.add(
            none ? "empty() returns True. Nobody is waiting." : `empty() returns False. ${line.join(" and ")} are still waiting.`,
            cells(line, { label }),
            text("call", "empty()"),
            text("returns", shown(none)),
          );
        }
      }
      film.add(
        "The catch is in how you build it. Inside the class you may only use two lists, and only add or remove at their ends, the way a stack works.",
        cells(line, { label }),
        text("rule", "two lists, used only as stacks"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const inbox: number[] = [];
      const outbox: number[] = [];
      const rows = (inTones: Record<number, Tone> = {}, outTones: Record<number, Tone> = {}) => [
        cells(inbox, { label: "inbox (top on the right)", tones: inTones }),
        cells(outbox, { label: "outbox (top on the right)", tones: outTones }),
      ];
      film.add("Use two stacks. New items always go on top of the inbox. Items always leave from the top of the outbox.", ...rows());
      const session: (number | "pop" | "peek" | "empty")[] = [4, 7, 2, "pop", "peek", 9, "pop", "pop", "pop", "empty"];
      let pours = 0;
      let warned = false;
      for (const call of session) {
        if (typeof call === "number") {
          inbox.push(call);
          film.add(
            outbox.length
              ? `push(${call}) goes on top of the inbox, even though the outbox still holds items. The two only meet when the outbox runs dry.`
              : `push(${call}) goes on top of the inbox.`,
            ...rows({ [inbox.length - 1]: "lit" }),
            text("returns", "None"),
          );
          continue;
        }
        if (call === "empty") {
          const none = inbox.length === 0 && outbox.length === 0;
          film.add(`empty(): ${none ? "both stacks are empty, so True" : "something is still stored, so False"}.`, ...rows(), text("returns", shown(none), none ? "good" : undefined));
          continue;
        }
        if (outbox.length === 0) {
          pours++;
          if (pours === 1) {
            film.add(
              `${call}(): the outbox is empty, so pour the inbox into it. Take items off the top of the inbox one at a time and put each on the outbox.`,
              ...rows({ [inbox.length - 1]: "lit" }),
            );
            while (inbox.length) {
              const moved = inbox.pop()!;
              outbox.push(moved);
              film.add(
                inbox.length ? `Move ${moved} across.` : `Move ${moved} across. The pile is now upside down: ${moved}, the oldest item, is on top of the outbox.`,
                ...rows({}, { [outbox.length - 1]: inbox.length ? "lit" : "good" }),
              );
            }
          } else {
            const count = inbox.length;
            while (inbox.length) outbox.push(inbox.pop()!);
            film.add(
              `${call}(): the outbox has run dry again, so pour the inbox over. ${count === 1 ? `Only ${outbox[0]} is there to move.` : `${count} items move, and the oldest lands on top.`}`,
              ...rows({}, { [outbox.length - 1]: "good" }),
            );
          }
        } else if (call === "pop" && !warned && inbox.length > 0) {
          warned = true;
          film.add(
            `pop(): the outbox still has items, so do not pour. ${inbox[0]} in the inbox is newer than everything in the outbox. Pouring now would put it ahead of them.`,
            ...rows(tone(span(0, inbox.length - 1), "dim"), { [outbox.length - 1]: "lit" }),
          );
        }
        const top = outbox.length - 1;
        if (call === "peek") {
          film.add(`peek() returns the top of the outbox, ${outbox[top]}, and leaves it there. That is the front of the queue.`, ...rows({}, { [top]: "lit" }), text("returns", outbox[top], "lit"));
        } else {
          const front = outbox.pop()!;
          film.add(`pop() takes ${front} off the top of the outbox and returns it.`, ...rows(), text("returns", front, "good"));
        }
      }
      film.add(
        "Each item moves from the inbox to the outbox once in its life. One pop can move many items, but across a long run of calls that averages out to a few steps per call.",
        ...rows(),
      );
      return film.frames;
    },
  },

  {
    id: "prefix-tree",
    tier: 3,
    table: "design",
    io: { call: "ops" },
    prep: ["classes", "dicts", "trees"],
    title: "Prefix Tree",
    blurb: "Store words, then answer whether a word, or any word's beginning, is there.",
    fn: "Trie",
    starter: `class Trie:
    def __init__(self):
        # Set up whatever you need to hold the words.
        pass

    def insert(self, word):
        # Store word. Return nothing.
        pass

    def search(self, word):
        # Return True if exactly this word was inserted, otherwise False.
        pass

    def starts_with(self, prefix):
        # Return True if any inserted word begins with prefix, otherwise False.
        pass
`,
    statement: `Write a class \`Trie\` that stores words and answers two different questions about them. It has three methods:

- \`insert(word)\` stores \`word\`. It returns nothing. Inserting a word that is already stored changes nothing.
- \`search(word)\` returns \`True\` if exactly \`word\` was inserted, and \`False\` otherwise. The beginning of a stored word does not count: after inserting \`"lamp"\`, \`search("lam")\` is \`False\`.
- \`starts_with(prefix)\` returns \`True\` if at least one stored word begins with \`prefix\`, and \`False\` otherwise. A whole word counts as a beginning of itself, so after inserting \`"lamp"\`, \`starts_with("lamp")\` is \`True\`.

Every word and prefix is made of the lowercase letters \`a\` to \`z\` and is at least one letter long. Before anything is inserted, both questions answer \`False\`.

The collection gets large. A hidden test stores tens of thousands of words and then asks thousands of questions.

Each test makes one \`Trie()\` and calls its methods in the order shown, comparing what each call returns. Calls that return nothing give back \`None\`.`,
    examples: [
      { call: 't = Trie(); t.insert("lamp"); t.search("lam")', result: "False", why: '"lam" is only the beginning of a stored word.' },
      { call: 't = Trie(); t.insert("lamp"); t.starts_with("lam")', result: "True" },
      { call: 't = Trie(); t.insert("lamp"); t.insert("lam"); t.search("lam")', result: "True", why: 'Now "lam" was inserted as a word of its own.' },
    ],
    constraints: [
      "1 <= len(word), len(prefix) <= 50",
      "Only the lowercase letters a to z",
      "Up to 50,000 calls in one test",
      "Return real booleans: True or False.",
    ],
    tests: [
      {
        args: [["Trie", "insert", "search", "search", "starts_with", "starts_with"], [[], ["lamp"], ["lamp"], ["lam"], ["lam"], ["lamps"]]],
        expected: [null, null, true, false, true, false],
        label: "a whole word versus its beginning",
      },
      {
        args: [["Trie", "insert", "insert", "search", "search", "starts_with"], [[], ["lamp"], ["lam"], ["lam"], ["la"], ["l"]]],
        expected: [null, null, null, true, false, true],
        label: "one word inside another",
      },
      {
        args: [
          ["Trie", "insert", "insert", "insert", "insert", "starts_with", "starts_with", "starts_with", "search", "search", "starts_with", "search"],
          [[], ["mint"], ["mind"], ["moss"], ["nest"], ["mi"], ["mo"], ["mu"], ["min"], ["moss"], ["n"], ["ne"]],
        ],
        expected: [null, null, null, null, null, true, true, false, false, true, true, false],
        label: "words that share some letters",
        hidden: true,
      },
      {
        args: [["Trie", "search", "starts_with"], [[], ["a"], ["a"]]],
        expected: [null, false, false],
        label: "nothing stored yet",
        hidden: true,
      },
      {
        args: [["Trie", "insert", "search", "starts_with", "search"], [[], ["go"], ["gone"], ["gon"], ["go"]]],
        expected: [null, null, false, false, true],
        label: "asking past the end of a word",
        hidden: true,
      },
      {
        args: [["Trie", "insert", "insert", "search", "starts_with", "search"], [[], ["echo"], ["echo"], ["echo"], ["echo"], ["ech"]]],
        expected: [null, null, null, true, true, false],
        label: "the same word inserted twice",
        hidden: true,
      },
      {
        args: [["Trie", "insert", "insert", "search", "starts_with", "search", "starts_with"], [[], ["a"], ["ab"], ["a"], ["a"], ["b"], ["b"]]],
        expected: [null, null, null, true, true, false, false],
        label: "one-letter words",
        hidden: true,
      },
      {
        // 30,000 four-letter words, every even number from 0 to 59,998 spelled in base 26
        // (a = 0, b = 1, ...). Then 6,000 rounds of three questions: a beginning that
        // exists, a beginning starting with z that does not, and a word that is stored
        // only when its number is even.
        argsPy:
          "(lambda w, n, q: (['Trie'] + ['insert'] * n + ['starts_with', 'starts_with', 'search'] * q, [[]] + [[w(2 * i)] for i in range(n)] + [a for j in range(q) for a in ([w(2 * j)[:3]], ['z' + w(2 * j)[1:3]], [w(j)])]))(lambda i: ''.join(chr(97 + i // 26 ** k % 26) for k in (3, 2, 1, 0)), 30000, 6000)",
        expectedPy: "(lambda n, q: [None] * (n + 1) + [x for j in range(q) for x in (True, False, j % 2 == 0)])(30000, 6000)",
        label: "30,000 words and 18,000 questions",
        hidden: true,
      },
    ],
    parSeconds: 600,
    pattern: "trie",
    hints: {
      nudge:
        "Words that begin the same way could share the storage for that beginning. If you could follow a word through your storage one letter at a time, how far you get would answer both questions.",
      blueprint: [
        "Make a small node class with a dictionary from a letter to the node below it, and a flag that says whether an inserted word ends at this node.",
        "The Trie keeps one root node that stands for the empty beginning.",
        "insert: start at the root and follow the word one letter at a time, making a new node whenever a letter is missing. Set the flag on the node of the last letter.",
        "To answer either question, start at the root and follow the letters. If one is missing, the answer is False.",
        "If you reach the last letter: starts_with returns True, and search returns the flag of the node you stopped on.",
      ],
    },
    debrief: {
      summary:
        'Each node stands for one beginning, so every word that starts with "car" shares the same first three nodes. Following a word costs one dictionary step per letter, however many words are stored. A plain list of words makes starts_with compare the prefix against every stored word, which is what the big test punishes.',
      time: "O(L) per call, where L is the length of the word or prefix",
      space: "O(total letters inserted)",
      interviewTip:
        "Explain why the end flag exists: without it you cannot tell a stored word from the beginning of a longer one, and that is exactly the difference between search and starts_with. Then name a real use, such as autocomplete or a spell checker, since interviewers often ask for one.",
    },
    demo: () => {
      const film = new Film();
      const words: string[] = [];
      const label = "words inserted so far";
      film.add(
        "This class stores words and answers two different questions: was this exact word stored, and does any stored word begin with these letters?",
        cells(words, { label }),
        text("call", "Trie()"),
        text("returns", "None"),
      );
      const session: ["insert" | "search" | "starts_with", string][] = [
        ["insert", "cart"],
        ["insert", "car"],
        ["insert", "dog"],
        ["search", "car"],
        ["search", "ca"],
        ["starts_with", "ca"],
        ["starts_with", "cars"],
        ["starts_with", "dog"],
      ];
      for (const [op, word] of session) {
        const call = `${op}("${word}")`;
        if (op === "insert") {
          words.push(word);
          film.add(`${call} stores the word. It returns nothing.`, cells(words, { label, tones: { [words.length - 1]: "lit" } }), text("call", call), text("returns", "None"));
          continue;
        }
        const begins = words.map((w, i) => (w.startsWith(word) ? i : -1)).filter((i) => i >= 0);
        const exact = words.indexOf(word);
        let note: string;
        let hits: number[];
        if (op === "search") {
          hits = exact >= 0 ? [exact] : [];
          note =
            exact >= 0
              ? `${call} returns True. "${word}" was inserted as a word of its own.`
              : begins.length
                ? `${call} returns False. "${word}" is the beginning of ${begins.length === 1 ? "a stored word" : `${spell(begins.length)} stored words`}, but it was never inserted itself.`
                : `${call} returns False. "${word}" was never inserted.`;
        } else {
          hits = begins;
          note =
            exact >= 0
              ? `${call} returns True. A whole word counts as a beginning of itself.`
              : begins.length
                ? `${call} returns True. ${begins.length === 1 ? "A stored word begins" : `${spell(begins.length)[0].toUpperCase()}${spell(begins.length).slice(1)} stored words begin`} with "${word}", and one would be enough.`
                : `${call} returns False. No stored word begins with all ${spell(word.length)} of those letters.`;
        }
        const answer = hits.length > 0;
        film.add(note, cells(words, { label, tones: tone(hits, "good") }), text("call", call), text("returns", shown(answer), answer ? "good" : "hot"));
      }
      film.add(
        "The real tests store tens of thousands of words and ask thousands of questions, so each answer has to come back quickly.",
        cells(words, { label }),
        text("rule", "fast at any number of words"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const label = "the prefix tree (green: a word ends here)";
      const stored: string[] = [];
      /** The tree with ends marked green, plus extra tones laid on top. */
      const picture = (partial: string, extra: (t: ReturnType<typeof drawTrie>) => Record<number, Tone>) => {
        const t = drawTrie(stored, partial);
        return tree(t.values, { label, tones: { ...tone(t.ends, "good"), ...extra(t) } });
      };
      film.add(
        "Store the words as a tree of letters. The top node, marked *, holds no letter. Each step down adds one letter, so every node stands for the beginning spelled on the way to it.",
        picture("", () => ({})),
      );
      const first = "cat";
      for (let i = 0; i < first.length; i++) {
        const sofar = first.slice(0, i + 1);
        const done = i === first.length - 1;
        if (done) stored.push(first);
        const above = i === 0 ? "the top" : first[i - 1];
        film.add(
          done
            ? `No ${first[i]} below ${above} either, so make one. That was the last letter, so mark this node as the end of a word.`
            : i === 0
              ? `insert("${first}"): start at the top. There is no ${first[i]} below it yet, so make a node for ${first[i]} and step down to it.`
              : `No ${first[i]} below ${above}, so make one and step down.`,
          chars(first, { label: "inserting", pointers: { i }, tones: tone(span(0, i), "lit") }),
          picture(done ? "" : sofar, (t) => {
            const path = t.path(sofar);
            return { ...tone(path.slice(0, -1), "cool"), [path[path.length - 1]]: done ? "good" : "lit" };
          }),
        );
      }
      const more: [string, string][] = [
        ["car", 'insert("car"): c and a are already there, so walk down through them. Only r is new. Make it and mark it as the end of a word.'],
        ["cart", 'insert("cart"): c, a and r are already there. Add t below r and mark it. The letters c and a are now stored once for three words.'],
        ["dog", 'insert("dog"): there is no d below the top, so every letter is new. The word starts a second branch.'],
      ];
      for (const [word, note] of more) {
        const before = drawTrie(stored);
        const known = before.path(word).length;
        stored.push(word);
        film.add(
          note,
          chars(word, { label: "inserting", tones: { ...tone(span(0, known - 1), "cool"), ...tone(span(known, word.length - 1), "lit") } }),
          picture("", (t) => {
            const path = t.path(word);
            return { ...tone(path.slice(0, known), "cool"), ...tone(path.slice(known, -1), "lit"), [path[path.length - 1]]: "good" };
          }),
        );
      }
      const ask = "ca";
      film.add(
        `search("${ask}"): start at the top and follow the letters. c is there, and a is there below it.`,
        chars(ask, { label: "asking about", pointers: { i: ask.length - 1 }, tones: tone(span(0, ask.length - 1), "cool") }),
        picture("", (t) => {
          const path = t.path(ask);
          return { ...tone(path.slice(0, -1), "cool"), [path[path.length - 1]]: "lit" };
        }),
      );
      film.add(
        `But the a node is not marked as the end of a word, so "${ask}" was never inserted on its own. search returns False.`,
        chars(ask, { label: "asking about" }),
        picture("", (t) => {
          const path = t.path(ask);
          return { ...tone(path.slice(0, -1), "cool"), [path[path.length - 1]]: "hot" };
        }),
        text("returns", "False", "hot"),
      );
      film.add(
        `starts_with("${ask}") follows the same two letters. Reaching the node is all it needs: every word below it begins with "${ask}". It returns True.`,
        chars(ask, { label: "asking about", tones: tone(span(0, ask.length - 1), "good") }),
        picture("", (t) => {
          const path = t.path(ask);
          return { ...tone(path.slice(0, -1), "cool"), [path[path.length - 1]]: "lit" };
        }),
        text("returns", "True", "good"),
      );
      const whole = "cart";
      film.add(
        `search("${whole}") follows c, a, r and t, and stops on a node marked as the end of a word. It returns True.`,
        chars(whole, { label: "asking about", tones: tone(span(0, whole.length - 1), "good") }),
        picture("", (t) => {
          const path = t.path(whole);
          return { ...tone(path.slice(0, -1), "cool"), [path[path.length - 1]]: "good" };
        }),
        text("returns", "True", "good"),
      );
      const miss = "co";
      film.add(
        `starts_with("${miss}"): c is there, but nothing below it is an o. The walk falls off the tree, so no stored word begins with "${miss}". It returns False.`,
        chars(miss, { label: "asking about", pointers: { i: 1 }, tones: { 0: "cool", 1: "hot" } }),
        picture("", (t) => ({ [t.path("c")[0]]: "hot" })),
        text("returns", "False", "hot"),
      );
      film.add(
        "Every question took one step per letter of the question. Storing ten words or a hundred thousand makes no difference to that.",
        picture("", () => ({})),
      );
      return film.frames;
    },
  },

  {
    id: "lru-cache",
    tier: 4,
    table: "design",
    io: { call: "ops" },
    prep: ["classes", "dicts", "linked-lists", "big-o"],
    title: "LRU Cache",
    blurb: "A fixed-size store that throws out whatever has gone unused the longest.",
    fn: "LRUCache",
    starter: `class LRUCache:
    def __init__(self, capacity):
        # Set up an empty cache that holds at most capacity keys.
        pass

    def get(self, key):
        # Return the value stored for key, or -1 if it is not stored.
        pass

    def put(self, key, value):
        # Store value under key, making room if needed. Return nothing.
        pass
`,
    statement: `Write a class \`LRUCache\` that holds up to \`capacity\` key and value pairs, and makes room by throwing out the key that has gone unused the longest.

- \`LRUCache(capacity)\` makes an empty cache that holds at most \`capacity\` keys.
- \`get(key)\` returns the value stored under \`key\`, or \`-1\` if the key is not stored. Finding the key counts as a **use** of it.
- \`put(key, value)\` stores \`value\` under \`key\` and returns nothing. It counts as a use of \`key\`. If the key is already stored, its value is replaced. If the key is new and the cache is already full, first throw out the stored key whose last use is the oldest, then store the new one.

A \`get\` for a key that is not stored returns \`-1\` and changes nothing.

**Both methods must be fast however big the cache is.** A hidden test fills a cache with tens of thousands of keys and keeps it full while it reads and writes.

Keys and values are whole numbers, zero or more. Each test makes one \`LRUCache(capacity)\` and calls its methods in the order shown, comparing what each call returns. Calls that return nothing give back \`None\`.`,
    examples: [
      { call: "c = LRUCache(2); c.put(1, 100); c.put(2, 200); c.get(1)", result: "100" },
      {
        call: "c = LRUCache(2); c.put(1, 100); c.put(2, 200); c.get(1); c.put(3, 300); c.get(2)",
        result: "-1",
        why: "Reading key 1 left key 2 as the one used longest ago, so storing key 3 threw out key 2.",
      },
      {
        call: "c = LRUCache(2); c.put(1, 100); c.put(2, 200); c.put(1, 111); c.put(3, 300); c.get(1)",
        result: "111",
        why: "Replacing key 1's value counted as a use, so key 2 was the one thrown out.",
      },
    ],
    constraints: ["1 <= capacity <= 30,000", "0 <= key, value <= 1,000,000,000", "Up to 120,000 calls in one test"],
    tests: [
      {
        args: [
          ["LRUCache", "put", "put", "get", "put", "get", "get", "get"],
          [[2], [1, 100], [2, 200], [1], [3, 300], [2], [3], [1]],
        ],
        expected: [null, null, null, 100, null, -1, 300, 100],
        label: "a read keeps a key safe",
      },
      {
        args: [
          ["LRUCache", "put", "put", "put", "put", "get", "get"],
          [[2], [1, 100], [2, 200], [1, 111], [3, 300], [1], [2]],
        ],
        expected: [null, null, null, null, null, 111, -1],
        label: "replacing a value counts as a use",
      },
      {
        args: [
          ["LRUCache", "put", "get", "put", "get", "get"],
          [[1], [5, 50], [5], [6, 60], [5], [6]],
        ],
        expected: [null, null, 50, null, -1, 60],
        label: "room for one key",
        hidden: true,
      },
      {
        args: [
          ["LRUCache", "put", "put", "get", "put", "get", "get", "get"],
          [[2], [1, 1], [2, 2], [9], [3, 3], [1], [2], [3]],
        ],
        expected: [null, null, null, -1, null, -1, 2, 3],
        label: "asking for a missing key changes nothing",
        hidden: true,
      },
      {
        args: [
          ["LRUCache", "put", "put", "put", "get", "put", "get", "get"],
          [[2], [4, 1], [4, 2], [4, 3], [4], [5, 5], [4], [5]],
        ],
        expected: [null, null, null, null, 3, null, 3, 5],
        label: "the same key put again and again",
        hidden: true,
      },
      {
        args: [
          ["LRUCache", "put", "put", "put", "get", "get", "put", "get", "put", "get", "get", "get", "get"],
          [[3], [1, 10], [2, 20], [3, 30], [2], [1], [4, 40], [3], [5, 50], [2], [1], [4], [5]],
        ],
        expected: [null, null, null, null, 20, 10, null, -1, null, -1, 10, 40, 50],
        label: "reads change who goes next",
        hidden: true,
      },
      {
        args: [
          ["LRUCache", "put", "put", "get", "put", "get", "get", "get"],
          [[2], [0, 0], [1, 0], [0], [2, 5], [1], [0], [2]],
        ],
        expected: [null, null, null, 0, null, -1, 0, 5],
        label: "keys and values of zero",
        hidden: true,
      },
      {
        // Fill 20,000 keys. Then 30,000 rounds: read key 0 (so it never gets old), store a
        // new key (which throws out the oldest of the rest: key t + 1), and check that it went.
        argsPy:
          "(lambda c, m: (['LRUCache'] + ['put'] * c + ['get', 'put', 'get'] * m, [[c]] + [[k, 3 * k + 1] for k in range(c)] + [a for t in range(m) for a in ([0], [c + t, 3 * (c + t) + 1], [t + 1])]))(20000, 30000)",
        expectedPy: "(lambda c, m: [None] * (c + 1) + [1, None, -1] * m)(20000, 30000)",
        label: "20,000 keys and 30,000 newcomers",
        hidden: true,
      },
    ],
    parSeconds: 900,
    pattern: "design",
    hints: {
      nudge:
        "You need two things quickly: finding a key, and knowing whose turn it is to leave. A dictionary does the first. For the second, which structure lets you pull one item out of the middle of a line and put it at the back without shifting everything else?",
      blueprint: [
        "Keep a doubly linked list of nodes, each holding a key and its value, ordered from the oldest use to the newest. Two placeholder nodes at the ends save you from checking for None.",
        "Keep a dictionary from each key to its node.",
        "get: look up the node. If it is missing, return -1. Otherwise unhook the node from its two neighbors, attach it at the newest end, and return its value.",
        "put on a stored key: change the node's value and move the node to the newest end.",
        "put on a new key: if the cache is full, unhook the node at the oldest end and delete its key from the dictionary. Then make a node for the new key, attach it at the newest end, and add it to the dictionary.",
      ],
    },
    debrief: {
      summary:
        "The dictionary finds any node in one step, and because each node knows both neighbors, it can be cut out and moved to the newest end with a few link changes. The node to throw out is always at the oldest end, so choosing it takes no search. Python's collections.OrderedDict bundles the same pair (move_to_end and popitem(last=False)) and is a fine shortcut in your own code; the reference solution writes the list out by hand because that is what interviewers ask for.",
      time: "O(1) per call",
      space: "O(capacity)",
      interviewTip:
        "Expect to be asked to build it without OrderedDict. Explain why each node stores its key: when the oldest node is thrown out, you need its key to delete it from the dictionary. Mention the placeholder head and tail nodes; they remove most of the edge cases.",
    },
    demo: () => {
      const film = new Film();
      const cache = new LruModel(2);
      const label = "stored keys and their values";
      film.add(
        `A cache keeps a limited number of keys. This one holds ${spell(cache.capacity)}. When it is full and a new key arrives, the key that has gone unused the longest is thrown out.`,
        dict(cache.entries(), { label }),
        text("call", `LRUCache(${cache.capacity})`),
        text("returns", "None"),
      );
      const session: [number, number?][] = [[1, 100], [2, 200], [1], [3, 300], [2], [1, 150], [4, 400], [3], [1]];
      for (const [key, value] of session) {
        if (value === undefined) {
          const got = cache.get(key);
          const hit = got !== -1;
          film.add(
            hit ? `get(${key}) returns ${got}. Reading a key counts as using it.` : `get(${key}) returns -1. Key ${key} is not stored any more.`,
            dict(cache.entries(), { label, tones: hit ? { [String(key)]: "lit" } : {} }),
            text("call", `get(${key})`),
            text("returns", got, hit ? "good" : "hot"),
          );
          continue;
        }
        const replacing = cache.data.has(key);
        const thrown = cache.put(key, value);
        const call = `put(${key}, ${value})`;
        const note = replacing
          ? `${call} replaces key ${key}'s value. That counts as a use too.`
          : thrown !== null
            ? `${call}. The cache is full, so a key must go. Key ${thrown} has gone the longest without being used, so it is thrown out and key ${key} goes in.`
            : `${call} stores ${value} under key ${key}. It returns nothing.`;
        film.add(
          note,
          dict(cache.entries(), { label, tones: { [String(key)]: "lit" } }),
          text("call", call),
          text("returns", "None"),
          ...(thrown !== null ? [text("thrown out", `key ${thrown}`, "hot")] : []),
        );
      }
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const cache = new LruModel(3);
      const node = (key: number, value: number) => `${key}:${value}`;
      const parts = (lit: number | null, done: Tone = "lit") => {
        const order = cache.order;
        const at = lit === null ? -1 : order.indexOf(lit);
        return [
          dict(cache.entries(node), { label: "dictionary: key to its node", tones: lit !== null && at >= 0 ? { [String(lit)]: done } : {} }),
          chain(
            order.map((k) => node(k, cache.data.get(k)!)),
            { label: "linked list of nodes, oldest use on the left", tones: at >= 0 ? { [at]: done } : {}, ...(order.length ? { pointers: { oldest: 0, newest: order.length - 1 } } : {}) },
          ),
        ];
      };
      film.add(
        "Two structures work together. A dictionary finds any key's node in one step. A linked list keeps the nodes in order of use, with the oldest use on the left and the newest on the right.",
        ...parts(null),
      );
      const session: [number, number?][] = [[1, 10], [2, 20], [3, 30], [1], [4, 40], [3], [5, 50], [2], [4, 44]];
      let puts = 0;
      let reads = 0;
      let throws = 0;
      for (const [key, value] of session) {
        if (value === undefined) {
          const got = cache.get(key);
          if (got === -1) {
            film.add(`get(${key}). The dictionary has no key ${key}, so return -1 and change nothing.`, ...parts(null), text("returns", -1, "hot"));
            continue;
          }
          reads++;
          film.add(
            reads === 1
              ? `get(${key}). The dictionary hands over key ${key}'s node at once. Each node links to both neighbors, so it can be unhooked and reattached at the newest end. Return ${got}.`
              : `get(${key}) moves key ${key}'s node to the newest end the same way and returns ${got}.`,
            ...parts(key),
            text("returns", got, "good"),
          );
          continue;
        }
        const replacing = cache.data.has(key);
        const thrown = cache.put(key, value);
        puts++;
        let note: string;
        if (replacing) {
          note = `put(${key}, ${value}). Key ${key} is already stored, so change its node's value and move the node to the newest end. Nothing is thrown out.`;
        } else if (thrown !== null) {
          throws++;
          note =
            throws === 1
              ? `put(${key}, ${value}). The cache is full, so the node at the oldest end goes: key ${thrown}. The node holds its own key, which is how we know what to delete from the dictionary.`
              : `put(${key}, ${value}). Full again. The oldest end now holds key ${thrown}, so key ${thrown} is thrown out and key ${key} goes in at the newest end.`;
        } else {
          note =
            puts === 1
              ? `put(${key}, ${value}). A new key: make a node holding the key and value, attach it at the newest end of the list, and file it in the dictionary.`
              : cache.data.size === cache.capacity
                ? `put(${key}, ${value}). The cache now holds ${spell(cache.capacity)} keys, as many as it can.`
                : `put(${key}, ${value}). Another new node at the newest end.`;
        }
        film.add(note, ...parts(key), text("returns", "None"), ...(thrown !== null ? [text("thrown out", `key ${thrown}`, "hot")] : []));
      }
      film.add(
        "Every call was one dictionary lookup and a few link changes around one node. Nothing walked the list, so each call takes the same time at any size.",
        ...parts(null),
      );
      return film.frames;
    },
  },

  {
    id: "running-median",
    tier: 4,
    table: "design",
    io: { call: "ops" },
    prep: ["classes", "lists", "big-o"],
    title: "Running Median",
    blurb: "Numbers keep arriving. Report the middle one whenever you are asked.",
    fn: "MedianFinder",
    starter: `class MedianFinder:
    def __init__(self):
        # Set up whatever you need to hold the numbers.
        pass

    def add(self, num):
        # Add num to the collection. Return nothing.
        pass

    def median(self):
        # Return the median of every number added so far, as a float.
        pass
`,
    statement: `Write a class \`MedianFinder\` that collects whole numbers one at a time and can report their median at any point. It has two methods:

- \`add(num)\` adds \`num\` to the collection. It returns nothing.
- \`median()\` returns the median of every number added so far, as a float.

The median is the middle value once the numbers are put in order. With an odd count it is the single middle value: for 4, 9 and 1 it is \`4.0\`. With an even count it is the average of the two middle values: for 4 and 9 it is \`6.5\`. The same number can be added more than once, and every copy counts.

\`median\` is only called after at least one \`add\`.

**\`median\` is called often.** In the large hidden test it is called after every one of 70,000 additions, so putting all the numbers in order on each call is too slow.

Each test makes one \`MedianFinder()\` and calls its methods in the order shown, comparing what each call returns. Calls that return nothing give back \`None\`.`,
    examples: [
      { call: "m = MedianFinder(); m.add(4); m.add(9); m.add(1); m.median()", result: "4.0", why: "In order: 1, 4, 9. The middle one is 4." },
      { call: "m = MedianFinder(); m.add(4); m.add(9); m.median()", result: "6.5", why: "Two numbers, so the average of 4 and 9." },
      { call: "m = MedianFinder(); m.add(5); m.add(5); m.add(1); m.median()", result: "5.0", why: "In order: 1, 5, 5. Both copies of 5 count." },
    ],
    constraints: ["-1,000,000 <= num <= 1,000,000", "Up to 150,000 calls in one test", "median is only called after at least one add"],
    tests: [
      {
        args: [["MedianFinder", "add", "median", "add", "median", "add", "median"], [[], [4], [], [9], [], [1], []]],
        expectedPy: "[None, None, 4.0, None, 6.5, None, 4.0]",
        label: "odd and even counts",
      },
      {
        args: [["MedianFinder", "add", "add", "add", "add", "median"], [[], [10], [2], [7], [3], []]],
        expectedPy: "[None, None, None, None, None, 5.0]",
        label: "numbers arriving out of order",
      },
      {
        args: [["MedianFinder", "add", "add", "median", "add", "median"], [[], [-5], [-1], [], [-10], []]],
        expectedPy: "[None, None, None, -3.0, None, -5.0]",
        label: "negative numbers",
        hidden: true,
      },
      {
        args: [
          ["MedianFinder", "add", "add", "add", "median", "add", "median", "add", "add", "median"],
          [[], [2], [2], [2], [], [8], [], [8], [8], []],
        ],
        expectedPy: "[None, None, None, None, 2.0, None, 2.0, None, None, 5.0]",
        label: "repeated values",
        hidden: true,
      },
      {
        args: [["MedianFinder", "add", "median"], [[], [0], []]],
        expectedPy: "[None, None, 0.0]",
        label: "a single number",
        hidden: true,
      },
      {
        args: [
          ["MedianFinder", "add", "median", "add", "median", "add", "median", "add", "median", "add", "median"],
          [[], [50], [], [40], [], [30], [], [20], [], [10], []],
        ],
        expectedPy: "[None, None, 50.0, None, 45.0, None, 40.0, None, 35.0, None, 30.0]",
        label: "numbers that only go down",
        hidden: true,
      },
      {
        args: [
          ["MedianFinder", "add", "add", "add", "add", "add", "median", "add", "median", "add", "median"],
          [[], [1], [2], [3], [4], [5], [], [0], [], [-1], []],
        ],
        expectedPy: "[None, None, None, None, None, None, 3.0, None, 2.5, None, 2.0]",
        label: "the middle moves back down",
        hidden: true,
      },
      {
        args: [["MedianFinder", "add", "add", "median", "add", "median"], [[], [1000000], [-1000000], [], [1000000], []]],
        expectedPy: "[None, None, None, 0.0, None, 1000000.0]",
        label: "the largest and smallest numbers allowed",
        hidden: true,
      },
      {
        // 70,000 additions that alternate between the low end and the high end:
        // 0, 70000, 1, 69999, 2, ... After an odd count c the median is (c - 1) // 2;
        // after an even count it is exactly 35,000, halfway between the two ends.
        argsPy:
          "(lambda p: (['MedianFinder'] + ['add', 'median'] * (2 * p), [[]] + [a for k in range(2 * p) for a in ([k // 2 if k % 2 == 0 else 2 * p - k // 2], [])]))(35000)",
        expectedPy: "(lambda p: [None] + [x for c in range(1, 2 * p + 1) for x in (None, float((c - 1) // 2) if c % 2 else float(p))])(35000)",
        label: "70,000 numbers, the median after each one",
        hidden: true,
      },
    ],
    parSeconds: 840,
    pattern: "heap",
    hints: {
      nudge:
        "The median only depends on two numbers: the largest of the smaller half and the smallest of the larger half. What would keep exactly those two within reach while numbers keep arriving?",
      blueprint: [
        "Split the numbers into a lower half and an upper half. Keep the lower half in a max-heap (with heapq, push the negated numbers) and the upper half in a min-heap.",
        "add: if the lower half is empty, or the number is not above the lower half's top, push it onto the lower half. Otherwise push it onto the upper half.",
        "Rebalance after every add: if the lower half has two more items than the upper half, move its top across. If the upper half has more items than the lower half, move its top back.",
        "median: if the lower half is bigger, its top is the answer. If the halves are the same size, return the average of the two tops.",
        "Return a float. Dividing by 2 gives one, and float() covers the odd case.",
      ],
    },
    debrief: {
      summary:
        "After every add, each number in the lower half is at most each number in the upper half, and the two sizes differ by at most one. So the middle values are always the tops of the two heaps, where reading them costs nothing. Each add does a few pushes and pops, O(log n) each, instead of a sort of everything.",
      time: "O(log n) per add, O(1) per median",
      space: "O(n)",
      interviewTip:
        "Before coding, state the two rules you keep after every add: the halves are in order with each other, and their sizes differ by at most one. Point out that heapq only makes min-heaps, so the lower half stores negated numbers; forgetting to flip the sign back is the most common bug. Keeping one sorted list with bisect.insort is a fair first answer, but each insert shifts up to n items.",
    },
    demo: () => {
      const film = new Film();
      const added: number[] = [];
      const parts = (call: string, result: string, middle: number[] = []) => {
        const sorted = [...added].sort((a, b) => a - b);
        return [
          cells(added, { label: "added so far, in arrival order" }),
          cells(sorted, { label: "the same numbers in order", tones: tone(middle, "good") }),
          text("call", call),
          text("returns", result, middle.length ? "good" : undefined),
        ];
      };
      film.add(
        "Numbers arrive one at a time. At any moment you may be asked for the median: the middle value of everything added so far.",
        ...parts("MedianFinder()", "None"),
      );
      for (const num of [6, 2, 9, 4]) {
        added.push(num);
        film.add(`add(${num}) puts ${num} in the collection. It returns nothing.`, ...parts(`add(${num})`, "None"));
        const sorted = [...added].sort((a, b) => a - b);
        const n = sorted.length;
        const mid = n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2];
        const value = mid.reduce((sum, i) => sum + sorted[i], 0) / mid.length;
        const list = sorted.join(", ");
        film.add(
          n === 1
            ? `median() returns ${pyFloat(value)}. With one number, the middle is that number.`
            : n % 2
              ? `median() returns ${pyFloat(value)}. In order the numbers are ${list}, and the middle one is ${sorted[mid[0]]}.`
              : `median() returns ${pyFloat(value)}. In order the numbers are ${list}. An even count has two middle values, ${sorted[mid[0]]} and ${sorted[mid[1]]}, so return their average.`,
          ...parts("median()", pyFloat(value), mid),
        );
      }
      film.add(
        "In the big test, median() is called after every one of 70,000 additions, so it cannot afford to put all the numbers in order each time.",
        cells(added, { label: "added so far, in arrival order" }),
        text("rule", "median called after every add"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const low = new HeapModel((a, b) => a > b);
      const high = new HeapModel((a, b) => a < b);
      const lowLabel = "lower half (largest on top)";
      const highLabel = "upper half (smallest on top)";
      const heapPart = (heap: HeapModel, label: string, tones: Record<number, Tone>) =>
        heap.size ? tree(heap.items, { label, tones }) : cells([], { label });
      const median = () => (low.size > high.size ? low.top : (low.top + high.top) / 2);
      const at = (heap: HeapModel, value: number | null, t: Tone): Record<number, Tone> =>
        value !== null && heap.items.includes(value) ? { [heap.items.indexOf(value)]: t } : {};
      film.add(
        "Keep the smaller half of the numbers in one heap and the larger half in another. The lower heap keeps its largest number on top, the upper heap its smallest. Each heap is drawn as a tree.",
        heapPart(low, lowLabel, {}),
        heapPart(high, highLabel, {}),
      );
      const session: (number | "median")[] = [6, 2, 9, 4, "median", 7, 1, 8, "median"];
      for (const step of session) {
        if (step === "median") {
          const value = median();
          film.add(
            low.size > high.size
              ? `median(): the lower half has one extra number, so its top, ${low.top}, is the middle. Return ${pyFloat(value)}. No sorting, one look.`
              : `median(): the halves are the same size, so the two middle values are the two tops, ${low.top} and ${high.top}. Return their average, ${pyFloat(value)}.`,
            heapPart(low, lowLabel, { 0: "good" }),
            heapPart(high, highLabel, low.size > high.size ? {} : { 0: "good" }),
            text("returns", pyFloat(value), "good"),
          );
          continue;
        }
        const num = step;
        let note: string;
        let into: HeapModel;
        if (low.size === 0) {
          note = `add(${num}): the lower half is empty, so ${num} goes there.`;
          into = low;
        } else if (num <= low.top) {
          note = `add(${num}): ${num} is not above ${low.top}, the top of the lower half, so it goes in the lower half.`;
          into = low;
        } else {
          note = `add(${num}): ${num} is above ${low.top}, the top of the lower half, so it goes in the upper half.`;
          into = high;
        }
        into.push(num);
        let moved: number | null = null;
        if (low.size > high.size + 1) {
          moved = low.pop();
          high.push(moved);
          note += ` Now the lower half has two more numbers than the upper half, so its top, ${moved}, moves across.`;
        } else if (high.size > low.size) {
          moved = high.pop();
          low.push(moved);
          note += ` Now the upper half has more numbers, so its top, ${moved}, moves to the lower half.`;
        }
        const fresh = moved === num ? null : num;
        film.add(
          note,
          heapPart(low, lowLabel, { ...at(low, fresh, "lit"), ...at(low, moved, "cool") }),
          heapPart(high, highLabel, { ...at(high, fresh, "lit"), ...at(high, moved, "cool") }),
          text("median now", pyFloat(median())),
        );
      }
      film.add(
        "Each add is one push and at most one move, and a heap does each in about log n steps. median only reads the two tops, so it costs the same at any size.",
        heapPart(low, lowLabel, { 0: "good" }),
        heapPart(high, highLabel, { 0: "good" }),
      );
      return film.frames;
    },
  },

  {
    id: "lfu-cache",
    tier: 5,
    table: "design",
    io: { call: "ops" },
    prep: ["classes", "dicts", "linked-lists", "big-o"],
    title: "LFU Cache",
    blurb: "A fixed-size store that throws out the key used the fewest times.",
    fn: "LFUCache",
    starter: `class LFUCache:
    def __init__(self, capacity):
        # Set up an empty cache that holds at most capacity keys.
        pass

    def get(self, key):
        # Return the value stored for key, or -1 if it is not stored.
        pass

    def put(self, key, value):
        # Store value under key, making room if needed. Return nothing.
        pass
`,
    statement: `Write a class \`LFUCache\` that holds up to \`capacity\` key and value pairs and, when it is full, makes room by throwing out the key that has been used the fewest times.

- \`LFUCache(capacity)\` makes an empty cache that holds at most \`capacity\` keys. \`capacity\` can be \`0\`, and then nothing is ever stored.
- \`get(key)\` returns the value stored under \`key\`, or \`-1\` if the key is not stored. Finding the key counts as one **use** of it.
- \`put(key, value)\` stores \`value\` under \`key\` and returns nothing. If the key is already stored, its value is replaced and that counts as one use. A new key starts with one use.

When \`put\` brings a new key into a full cache, one stored key must go first:

- Throw out the key with the **fewest uses**.
- If several keys tie for the fewest uses, throw out the one whose **last use** came earliest.

An example of the tie rule, with capacity 2: \`put(1, 10)\`, \`put(2, 20)\`, \`get(2)\`, \`get(1)\`. Both keys now have two uses. The last use of key 2 was the \`get(2)\`, which came before the \`get(1)\`, so a following \`put(3, 30)\` throws out key 2 and keeps key 1.

A \`get\` for a key that is not stored returns \`-1\` and changes nothing. Uses only count while a key is stored: a key that is thrown out and later put again starts over at one use.

**Both methods must be fast however big the cache is.** A hidden test keeps thousands of keys stored and brings in a new one again and again.

Keys and values are whole numbers, zero or more. Each test makes one \`LFUCache(capacity)\` and calls its methods in the order shown, comparing what each call returns. Calls that return nothing give back \`None\`.`,
    examples: [
      {
        call: "c = LFUCache(2); c.put(1, 10); c.get(1); c.put(2, 20); c.put(3, 30); c.get(1)",
        result: "10",
        why: "Key 1 had two uses and key 2 only one, so key 2 was thrown out, even though key 1's last use was older.",
      },
      {
        call: "c = LFUCache(2); c.put(1, 10); c.put(2, 20); c.get(2); c.get(1); c.put(3, 30); c.get(2)",
        result: "-1",
        why: "A tie at two uses each. Key 2's last use came first, so key 2 was thrown out.",
      },
      { call: "c = LFUCache(0); c.put(1, 10); c.get(1)", result: "-1", why: "A cache with no room never stores anything." },
    ],
    constraints: ["0 <= capacity <= 10,000", "0 <= key, value <= 1,000,000,000", "Up to 80,000 calls in one test"],
    tests: [
      {
        args: [
          ["LFUCache", "put", "get", "put", "put", "get", "get", "get", "put", "get", "get", "get"],
          [[2], [1, 10], [1], [2, 20], [3, 30], [2], [1], [3], [4, 40], [1], [3], [4]],
        ],
        expected: [null, null, 10, null, null, -1, 10, 30, null, 10, -1, 40],
        label: "the fewest uses goes first",
      },
      {
        args: [
          ["LFUCache", "put", "put", "get", "get", "put", "get", "get", "get"],
          [[2], [1, 10], [2, 20], [2], [1], [3, 30], [2], [1], [3]],
        ],
        expected: [null, null, null, 20, 10, null, -1, 10, 30],
        label: "a tie goes to the older last use",
      },
      {
        args: [["LFUCache", "put", "get", "put", "get"], [[0], [1, 10], [1], [2, 20], [2]]],
        expected: [null, null, -1, null, -1],
        label: "a cache with no room",
        hidden: true,
      },
      {
        args: [
          ["LFUCache", "put", "put", "put", "put", "get", "get", "get"],
          [[2], [1, 10], [2, 20], [1, 11], [3, 30], [1], [2], [3]],
        ],
        expected: [null, null, null, null, null, 11, -1, 30],
        label: "replacing a value counts as a use",
        hidden: true,
      },
      {
        args: [
          ["LFUCache", "put", "get", "get", "get", "put", "put", "get", "put", "get", "get", "get"],
          [[2], [1, 1], [1], [1], [1], [2, 2], [3, 3], [2], [4, 4], [3], [1], [4]],
        ],
        expected: [null, null, 1, 1, 1, null, null, -1, null, -1, 1, 4],
        label: "a busy key outlasts the newcomers",
        hidden: true,
      },
      {
        args: [
          ["LFUCache", "put", "get", "put", "get", "get", "put", "get"],
          [[1], [1, 1], [1], [2, 2], [1], [2], [2, 5], [2]],
        ],
        expected: [null, null, 1, null, -1, 2, null, 5],
        label: "room for one key",
        hidden: true,
      },
      {
        args: [
          ["LFUCache", "put", "put", "get", "get", "get", "get", "put", "get", "get", "get", "put", "get", "get", "get"],
          [[2], [1, 1], [2, 2], [1], [2], [1], [2], [3, 3], [1], [2], [3], [4, 4], [3], [4], [2]],
        ],
        expected: [null, null, null, 1, 2, 1, 2, null, -1, 2, 3, null, -1, 4, 2],
        label: "counts climbing side by side",
        hidden: true,
      },
      {
        args: [
          ["LFUCache", "put", "get", "get", "put", "get", "get", "get", "put", "put", "get", "get", "get", "get"],
          [[2], [1, 10], [1], [1], [2, 20], [2], [2], [2], [3, 30], [1, 11], [5], [3], [1], [2]],
        ],
        expected: [null, null, 10, 10, null, 20, 20, 20, null, null, -1, -1, 11, 20],
        label: "a key that comes back starts over",
        hidden: true,
      },
      {
        // 10,000 keys: the first 5,000 are read once each (two uses), the other 5,000 are not.
        // Then 20,000 rounds: store a new key, check that the key just thrown out (h + t) is
        // gone, and read one of the busy keys. Plain "oldest use first" would throw out key 0.
        argsPy:
          "(lambda h, m: (['LFUCache'] + ['put'] * h + ['get'] * h + ['put'] * h + ['put', 'get', 'get'] * m, [[2 * h]] + [[k, 2 * k + 1] for k in range(h)] + [[k] for k in range(h)] + [[k, 2 * k + 1] for k in range(h, 2 * h)] + [a for t in range(m) for a in ([2 * h + t, 4 * h + 2 * t + 1], [h + t], [t % h])]))(5000, 20000)",
        expectedPy:
          "(lambda h, m: [None] * (h + 1) + [2 * k + 1 for k in range(h)] + [None] * h + [x for t in range(m) for x in (None, -1, 2 * (t % h) + 1)])(5000, 20000)",
        label: "10,000 keys and 20,000 newcomers",
        hidden: true,
      },
    ],
    parSeconds: 1200,
    pattern: "design",
    hints: {
      nudge:
        "The key to throw out is always the one used longest ago among those with the smallest count. If keys were filed by their count, and each file kept its keys in order of last use, where would that key be?",
      blueprint: [
        "Keep a dictionary from each key to its value and its use count.",
        "Keep a second dictionary from a use count to an OrderedDict of the keys with that count, oldest use first. Also remember the smallest count of any stored key.",
        "Using a key (a get that finds it, or a put on a stored key) moves it from its count's group to the end of the next count's group. If its old group is now empty and held the smallest count, the smallest count goes up by one.",
        "put on a new key when the cache is full: remove the first key from the smallest count's group, and delete it from the first dictionary.",
        "Then store the new key with a count of 1, add it to the end of group 1, and set the smallest count to 1. With capacity 0, put does nothing at all.",
      ],
    },
    debrief: {
      summary:
        "Filing keys by use count, with each file in order of last use, puts the next key to throw out at the front of the smallest count's file. The smallest count only ever changes in two ways: up by one when its last key gets used, or back to 1 when a new key arrives, so it never needs a search. Every call is a handful of dictionary steps.",
      time: "O(1) per call",
      space: "O(capacity)",
      interviewTip:
        "Walk through the tie rule on a tiny example before coding, and ask whether a put on a stored key counts as a use (here it does). The classic bugs are forgetting to raise the smallest count when its file empties, and storing the new key before throwing one out, which can throw out the newcomer itself.",
    },
    demo: () => {
      const film = new Film();
      const cache = new LfuModel(2);
      const label = "stored keys and their values";
      film.add(
        `This cache holds ${spell(cache.capacity)} keys. When it is full and a new key arrives, the key used the fewest times is thrown out. Among a tie, the one whose last use came earliest goes.`,
        dict(cache.entries(), { label }),
        text("call", `LFUCache(${cache.capacity})`),
        text("returns", "None"),
      );
      const session: [number, number?][] = [[1, 10], [1], [2, 20], [3, 30], [2], [3], [4, 40], [1]];
      for (const [key, value] of session) {
        if (value === undefined) {
          const got = cache.get(key);
          const hit = got !== -1;
          film.add(
            hit ? `get(${key}) returns ${got}. That counts as a use: key ${key} has now been used ${times(cache.uses(key))}.` : `get(${key}) returns -1. Key ${key} is not stored any more.`,
            dict(cache.entries(), { label, tones: hit ? { [String(key)]: "lit" } : {} }),
            text("call", `get(${key})`),
            text("returns", got, hit ? "good" : "hot"),
          );
          continue;
        }
        // Who could be thrown out, read before the put changes anything.
        const candidates = cache.data.has(key) || cache.data.size < cache.capacity ? [] : [...(cache.groups.get(cache.fewest) ?? [])];
        const others = [...cache.data.keys()].filter((k) => !candidates.includes(k));
        const fewest = cache.fewest;
        const thrown = cache.put(key, value);
        const call = `put(${key}, ${value})`;
        let note = `${call} stores ${value} under key ${key}. A new key starts with one use.`;
        if (thrown !== null && candidates.length === 1) {
          const other = others[0];
          note = `${call}. The cache is full. Key ${thrown} has been used ${times(fewest)}${other !== undefined ? ` and key ${other} ${times(cache.uses(other))}` : ""}, so key ${thrown} is thrown out.`;
        } else if (thrown !== null) {
          const [a, b] = candidates;
          note = `${call}. The cache is full. Keys ${a} and ${b} tie at ${spell(fewest)} uses each, the fewest. Key ${a}'s last use came earlier, so key ${a} is thrown out.`;
        }
        film.add(
          note,
          dict(cache.entries(), { label, tones: { [String(key)]: "lit" } }),
          text("call", call),
          text("returns", "None"),
          ...(thrown !== null ? [text("thrown out", `key ${thrown}`, "hot")] : []),
        );
      }
      const empty = new LfuModel(0);
      empty.put(1, 10);
      const got = empty.get(1);
      film.add(
        "A cache made with capacity 0 has no room at all. put stores nothing, so every get returns -1.",
        dict(empty.entries(), { label }),
        text("call", "LFUCache(0); put(1, 10); get(1)"),
        text("returns", got, "hot"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const cache = new LfuModel(3);
      const listName = (uses: number) => (uses === 1 ? "used-once" : uses === 2 ? "used-twice" : `used-${spell(uses)}-times`);
      const parts = (lit: number | null) => {
        const counts = [...cache.groups.keys()].sort((a, b) => a - b);
        return [
          dict(
            cache.entries((_, value, uses) => `${value}, ${uses} use${uses === 1 ? "" : "s"}`),
            { label: "dictionary: key to value and use count", tones: lit !== null && cache.data.has(lit) ? { [String(lit)]: "lit" } : {} },
          ),
          ...counts.map((uses) => {
            const keys = cache.groups.get(uses)!;
            const at = lit === null ? -1 : keys.indexOf(lit);
            const tones: Record<number, Tone> = {};
            if (uses === cache.fewest) tones[0] = "cool";
            if (at >= 0) tones[at] = "lit";
            return chain(keys, {
              label: `keys used ${times(uses)}, oldest use first${uses === cache.fewest ? " (smallest count)" : ""}`,
              tones,
            });
          }),
        ];
      };
      film.add(
        "Keep a dictionary from each key to its value and use count. Beside it, keep one list of keys per use count, in order of last use. The first key in the smallest count's list, in blue, is the next to go.",
        ...parts(null),
      );
      const session: [number, number?][] = [[1, 10], [2, 20], [3, 30], [1], [2], [4, 40], [4], [5, 50], [1], [2], [6, 60]];
      for (const [key, value] of session) {
        if (value === undefined) {
          const before = cache.uses(key);
          const fewest = cache.fewest;
          const got = cache.get(key);
          if (got === -1) {
            film.add(`get(${key}) returns -1. Key ${key} is not stored, so nothing changes.`, ...parts(null));
            continue;
          }
          const emptied = !cache.groups.has(before);
          let note = `get(${key}) returns ${got}. Key ${key} moves from the ${listName(before)} list to the end of the ${listName(before + 1)} list.`;
          if (emptied && fewest === before) note += ` The ${listName(before)} list is now empty, so the smallest count rises to ${before + 1}.`;
          film.add(note, ...parts(key));
          continue;
        }
        const fewest = cache.fewest;
        const full = !cache.data.has(key) && cache.data.size === cache.capacity;
        const thrown = cache.put(key, value);
        let note: string;
        if (thrown !== null) {
          note = `put(${key}, ${value}). The cache is full. The smallest count is ${fewest}, so look only at the ${listName(fewest)} list and throw out its first key, ${thrown}.`;
          note += fewest === 1 ? ` Key ${key} joins the end of that list.` : ` Key ${key} starts at one use, so the smallest count drops back to 1.`;
        } else if (cache.data.size === 1) {
          note = `put(${key}, ${value}). A new key starts with one use, so it goes on the end of the used-once list.`;
        } else {
          note = `put(${key}, ${value}) joins the end of the used-once list too.${cache.data.size === cache.capacity && !full ? " The cache is now full." : ""}`;
        }
        film.add(note, ...parts(key));
      }
      film.add(
        "No call ever searched. The key to throw out is always the first in the list for the smallest count, and that count only moves up by one or drops back to 1.",
        ...parts(null),
      );
      return film.frames;
    },
  },
];
