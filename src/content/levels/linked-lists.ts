import type { Level } from "../types";
import { Film, chain, span, text, tone, type ChainPart, type Tone } from "@/lib/viz";

/**
 * Side table: linked lists. Six levels, from turning one list around to
 * flipping it a group at a time. Every level hands the player ListNode heads.
 */

/** Shown at the top of every starter, so the player knows what a node looks like. */
const NODE_SHAPE = `# A node looks like this. It is already defined for you.
# class ListNode:
#     def __init__(self, val=0, next=None):
#         self.val = val
#         self.next = next
`;

/** A node for the films, the same shape as the Python ListNode. */
interface Node {
  val: number;
  next: Node | null;
}

/** Links `values` into a chain and returns every node in order. The last node links back to `loopTo` if it is 0 or more. */
function makeNodes(values: number[], loopTo = -1): Node[] {
  const nodes: Node[] = values.map((val) => ({ val, next: null }));
  for (let i = 0; i + 1 < nodes.length; i++) nodes[i].next = nodes[i + 1];
  if (loopTo >= 0 && nodes.length > 0) nodes[nodes.length - 1].next = nodes[loopTo];
  return nodes;
}

/** The nodes met by following links from `node`, stopping before `stop`, at None, or after `limit` nodes. */
function follow(node: Node | null, stop: Node | null = null, limit = 10): Node[] {
  const out: Node[] = [];
  let at = node;
  while (at && at !== stop && out.length < limit) {
    out.push(at);
    at = at.next;
  }
  return out;
}

const vals = (nodes: Node[]): number[] => nodes.map((node) => node.val);

/** Values written the way the game displays a list: [3, 9, 1]. */
const show = (values: (number | string)[]): string => `[${values.join(", ")}]`;

/** A group of nodes and the tone to paint them. Missing nodes (None) are dropped. */
const toned = (group: (Node | null)[], t: Tone): [Node[], Tone] => [group.filter((node): node is Node => node !== null), t];

interface DrawOpts {
  label: string;
  /** Groups of nodes and their tones. Later entries win. */
  paint?: [Node[], Tone][];
  /** Pointer name to the node it sits on. null puts it on None. Pointers to nodes not drawn are left out. */
  at?: Record<string, Node | null>;
  /** Stop before this node instead of running on to None. */
  stop?: Node | null;
  /** How a node is written. Defaults to its value. */
  name?: (node: Node) => string | number;
}

/** Draws the chain that starts at `head`, toning and pointing by node rather than by position. */
function draw(head: Node | null, opts: DrawOpts): ChainPart {
  const nodes = follow(head, opts.stop ?? null);
  const tones: Record<number, Tone> = {};
  for (const [group, t] of opts.paint ?? []) {
    for (const node of group) {
      const i = nodes.indexOf(node);
      if (i >= 0) tones[i] = t;
    }
  }
  const pointers: Record<string, number> = {};
  for (const [name, node] of Object.entries(opts.at ?? {})) {
    const i = node === null ? nodes.length : nodes.indexOf(node);
    if (i >= 0) pointers[name] = i;
  }
  return chain(
    nodes.map(opts.name ?? ((node) => node.val)),
    { label: opts.label, tones, pointers },
  );
}

export const linkedLists: Level[] = [
  {
    id: "reverse-linked-list",
    tier: 2,
    table: "linked-lists",
    prep: ["classes", "linked-lists", "loops"],
    io: { args: ["linked"], result: "linked" },
    title: "Reverse a Linked List",
    blurb: "Turn a chain of nodes around so it runs the other way.",
    fn: "reverse_list",
    starter: `${NODE_SHAPE}
def reverse_list(head):
    # Return the head of the reversed list.
    pass
`,
    statement: `\`head\` is the first node of a singly linked list. Each node keeps a value in \`val\` and a link to the next node in \`next\`. The last node's \`next\` is \`None\`.

Reverse the list so that its links run the other way, and return its new head: the node that used to be last.

The game writes a linked list in square brackets, like \`[7, 1, 9, 3]\`. That is only how lists are displayed. Your function really receives the head node, the one holding 7, and it must return a node. The game then follows the links from the node you return to show your answer as a list.

- An empty list arrives as \`None\`. Return \`None\`, which the game shows as \`[]\`.
- Values can repeat, and they can be negative or zero.

Some lists hold 50,000 nodes. Python stops a function that calls itself about 1,000 levels deep, so code that calls itself once per node will not reach the end of them.`,
    examples: [
      { call: "reverse_list([7, 1, 9, 3])", result: "[3, 9, 1, 7]", why: "The node holding 3 was last. Now it is the head, and the node holding 7 links to None." },
      { call: "reverse_list([5])", result: "[5]", why: "One node is already its own reverse." },
      { call: "reverse_list([])", result: "[]", why: "An empty list is None. There is nothing to reverse, so return None." },
    ],
    constraints: [
      "0 <= number of nodes <= 50,000",
      "-100,000 <= val <= 100,000",
      "Return a node, or None for an empty list.",
    ],
    tests: [
      { args: [[7, 1, 9, 3]], expected: [3, 9, 1, 7], label: "four nodes" },
      { args: [[2, 6]], expected: [6, 2], label: "two nodes swap places" },
      { args: [[5]], expected: [5], label: "a single node" },
      { args: [[]], expected: [], label: "an empty list", hidden: true },
      { args: [[4, 4, 1, 4]], expected: [4, 1, 4, 4], label: "repeated values", hidden: true },
      { args: [[-3, 0, 8, -1, 12]], expected: [12, -1, 8, 0, -3], label: "negative values and zero", hidden: true },
      { argsPy: "(list(range(50000)),)", expectedPy: "list(range(49999, -1, -1))", label: "50,000 nodes", hidden: true },
    ],
    parSeconds: 360,
    pattern: "linkedlist",
    hints: {
      nudge: "Each node points at the node after it, and you want it to point at the node before it. When you change a node's link, what do you lose unless you wrote it down first?",
      blueprint: [
        "Keep two names. prev is the head of the part you have already reversed, and it starts as None. curr is the node you are working on, and it starts at head.",
        "While curr is not None, first save curr.next in a third name. You are about to overwrite that link, and it is your only way to the rest of the list.",
        "Point curr.next back at prev. curr is now the front of the reversed part.",
        "Move both names one step: prev becomes curr, and curr becomes the node you saved.",
        "When curr reaches None, every link has been turned around and prev is on the old last node. Return prev.",
      ],
    },
    debrief: {
      summary:
        "Reversing a list only needs each link turned around, and the links can be turned one at a time on a single walk. prev holds the part already reversed and the saved next node holds the part still to do, so no node is ever cut off. Each node is visited once and only three names are used, however long the list is.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "Draw three boxes with arrows before you code and say the order out loud: save next, flip the link, move both names. Interviewers expect you to rewire the nodes you were given using constant extra memory, not to copy the values into a Python list and rebuild. If they ask for a recursive version, say that it makes one call per node, which is O(n) memory and too deep for Python on long lists.",
    },
    demo: () => {
      const film = new Film();
      const values = [7, 1, 9, 3];
      const reversed = [...values].reverse();
      const last = values.length - 1;
      film.add(
        "You get the first node of a linked list, called the head. Each node holds a value and a link to the next node. The last node links to None.",
        chain(values, { label: "the list you get", pointers: { head: 0 } }),
      );
      film.add(
        `Reversed, the same nodes run the other way. ${values[last]} was last and now comes first. The old head, ${values[0]}, now links to None.`,
        chain(values, { label: "before", pointers: { head: 0 }, tones: { 0: "cool", [last]: "lit" } }),
        chain(reversed, { label: "after", pointers: { head: 0 }, tones: { 0: "lit", [last]: "cool" } }),
      );
      film.add(
        `Return the new head, the node holding ${reversed[0]}. The game follows its links to show your answer as ${show(reversed)}.`,
        chain(reversed, { label: "after", pointers: { head: 0 }, tones: tone(span(0, last), "good") }),
        text("answer", show(reversed), "good"),
      );
      film.add(
        "The square brackets are only how the game displays a list. Your function receives a node and returns a node.",
        chain(values, { label: "what your function receives", pointers: { head: 0 } }),
        text("displayed as", show(values)),
      );
      film.add(
        "A list with one node is already reversed. Return that same node.",
        chain([5], { label: "the list you get", pointers: { head: 0 }, tones: { 0: "good" } }),
        text("answer", "[5]", "good"),
      );
      film.add(
        "An empty list arrives as None. There is nothing to reverse, so return None. The game shows it as [].",
        chain([], { label: "the list you get", pointers: { head: 0 } }),
        text("answer", "[]", "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nodes = makeNodes([7, 1, 9, 3]);
      const doneLabel = "reversed so far, starting at prev";
      const todoLabel = "still to do, starting at curr";
      let prev: Node | null = null;
      let curr: Node | null = nodes[0];
      film.add(
        "Walk the list once and turn each link around as you pass it. Keep two names: prev, the head of the part already reversed, and curr, the node you are on. Nothing is reversed yet, so prev is None.",
        draw(prev, { label: doneLabel, at: { prev } }),
        draw(curr, { label: todoLabel, at: { curr }, paint: [toned([curr], "lit")] }),
      );
      while (curr) {
        const next: Node | null = curr.next;
        film.add(
          next
            ? `First save the node after ${curr.val}, which is ${next.val}. Once ${curr.val}'s link changes, that saved name is the only way to the rest of the list.`
            : `The node after ${curr.val} is None. Save it anyway: it tells the loop where to stop.`,
          draw(prev, { label: doneLabel, at: { prev }, paint: [toned(follow(prev), "good")] }),
          draw(curr, { label: todoLabel, at: { curr, next }, paint: [toned([curr], "lit"), toned([next], "cool")] }),
        );
        const was: Node | null = prev;
        curr.next = prev;
        prev = curr;
        curr = next;
        film.add(
          `Point ${prev.val}'s link back at ${was ? was.val : "None"}. ${prev.val} now heads the reversed part. Move prev onto ${prev.val} and curr onto ${curr ? curr.val : "None"}.`,
          draw(prev, { label: doneLabel, at: { prev }, paint: [toned(follow(prev), "good"), toned([prev], "lit")] }),
          draw(curr, { label: todoLabel, at: { curr } }),
        );
      }
      const answer = vals(follow(prev));
      film.add(
        `Now curr is None, so every link is turned around, and prev is on ${answer[0]}, the old last node. Return prev: the list now reads ${show(answer)}.`,
        draw(prev, { label: doneLabel, at: { prev }, paint: [toned(follow(prev), "good")] }),
        draw(curr, { label: todoLabel, at: { curr } }),
        text("answer", show(answer), "good"),
      );
      return film.frames;
    },
  },

  {
    id: "middle-of-list",
    tier: 2,
    table: "linked-lists",
    prep: ["classes", "linked-lists", "loops", "big-o"],
    io: { args: ["linked"], result: "linked" },
    title: "Middle of a Linked List",
    blurb: "Find the node halfway along the chain.",
    fn: "middle_node",
    starter: `${NODE_SHAPE}
def middle_node(head):
    # Return the middle node itself, not its value.
    pass
`,
    statement: `\`head\` is the first node of a singly linked list with at least one node. Return the node in the middle of the list.

- With an odd number of nodes there is one middle node, with as many nodes after it as before it.
- With an even number of nodes, two nodes share the middle. Return the **second** of the two.

The game writes a linked list in square brackets, like \`[6, 2, 9, 4, 7]\`. That is only how lists are displayed. Your function receives the head node, and it must return a node, not a value.

The game shows the node you return the same way it shows any list: it follows the links from that node to the end. So if you return the middle node of \`[6, 2, 9, 4, 7]\`, the node holding 9, the answer is displayed as \`[9, 4, 7]\`.`,
    examples: [
      { call: "middle_node([6, 2, 9, 4, 7])", result: "[9, 4, 7]", why: "The middle node holds 9, with two nodes on each side. It is shown with the nodes that follow it." },
      { call: "middle_node([6, 2, 9, 4, 7, 1])", result: "[4, 7, 1]", why: "9 and 4 share the middle. The second of them, 4, is the answer." },
      { call: "middle_node([8])", result: "[8]", why: "One node is its own middle." },
    ],
    constraints: [
      "1 <= number of nodes <= 80,000",
      "-100,000 <= val <= 100,000",
      "Return a node from the list, not its value.",
      "The longest lists are too long for code that calls itself once per node.",
    ],
    tests: [
      { args: [[6, 2, 9, 4, 7]], expected: [9, 4, 7], label: "an odd count has one middle" },
      { args: [[6, 2, 9, 4, 7, 1]], expected: [4, 7, 1], label: "an even count: the second middle" },
      { args: [[8]], expected: [8], label: "a single node" },
      { args: [[3, 5]], expected: [5], label: "two nodes", hidden: true },
      { args: [[5, 5, 5, 5]], expected: [5, 5], label: "every value the same", hidden: true },
      { args: [[-4, 0, -9]], expected: [0, -9], label: "three nodes with negative values", hidden: true },
      { argsPy: "(list(range(80001)),)", expectedPy: "list(range(40000, 80001))", label: "80,001 nodes", hidden: true },
      { argsPy: "(list(range(80000)),)", expectedPy: "list(range(40000, 80000))", label: "80,000 nodes, an even count", hidden: true },
    ],
    parSeconds: 300,
    pattern: "linkedlist",
    hints: {
      nudge: "Counting the nodes and then walking again works. To do it in one walk: if one walker moves twice as fast as another, where is the slow one when the fast one runs out of list?",
      blueprint: [
        "Start two names at the head: slow and fast.",
        "Each round, move slow forward one node and fast forward two nodes.",
        "Keep going while fast is not None and fast.next is not None. Those two checks stop fast from stepping off the end of the list.",
        "When the loop stops, fast has gone twice as far as slow, so slow is halfway. With an even count, these checks leave slow on the second of the two middle nodes.",
        "Return slow, the node itself.",
      ],
    },
    debrief: {
      summary:
        "The fast walker covers two nodes for every one that slow covers, so when fast runs out of list, slow has gone exactly half as far. The loop condition decides which middle you get on an even count: stopping when fast or fast.next is None leaves slow on the second one. Counting the nodes and walking again is also O(n); the two-speed walk does it in one pass, and the same move finds loops and splits lists in half.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "Say which middle your loop returns on an even count, and prove it by tracing a two-node list out loud. A common follow-up asks for the first middle instead: keep going only while fast.next and fast.next.next both exist. Knowing both versions saves you on harder list problems that split a list in half.",
    },
    demo: () => {
      const film = new Film();
      const odd = [6, 2, 9, 4, 7];
      const even = [6, 2, 9, 4, 7, 1];
      const mid = Math.floor(odd.length / 2);
      const midEven = Math.floor(even.length / 2);
      film.add(
        "You get the head of a linked list. Return the node in the middle of it.",
        chain(odd, { label: "the list you get", pointers: { head: 0 } }),
      );
      film.add(
        `With ${odd.length} nodes there is one middle: the node holding ${odd[mid]}, with ${mid} nodes before it and ${odd.length - 1 - mid} after it.`,
        chain(odd, { label: "the list you get", pointers: { head: 0 }, tones: { ...tone(span(0, odd.length - 1), "dim"), [mid]: "good" } }),
      );
      film.add(
        `Return that node, not its value. The game shows a node by following its links to the end, so the answer is displayed as ${show(odd.slice(mid))}.`,
        chain(odd, { label: "the list you get", pointers: { answer: mid }, tones: tone(span(mid, odd.length - 1), "good") }),
        text("displayed as", show(odd.slice(mid)), "good"),
      );
      film.add(
        `With ${even.length} nodes, two nodes share the middle: ${even[midEven - 1]} and ${even[midEven]}.`,
        chain(even, { label: "an even count", pointers: { head: 0 }, tones: { [midEven - 1]: "lit", [midEven]: "lit" } }),
      );
      film.add(
        `Return the second of the two, the node holding ${even[midEven]}. It is displayed as ${show(even.slice(midEven))}.`,
        chain(even, { label: "an even count", pointers: { answer: midEven }, tones: { [midEven - 1]: "dim", ...tone(span(midEven, even.length - 1), "good") } }),
        text("displayed as", show(even.slice(midEven)), "good"),
      );
      film.add(
        "A list with one node is its own middle. Return the head.",
        chain([8], { label: "one node", pointers: { answer: 0 }, tones: { 0: "good" } }),
        text("displayed as", "[8]", "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const runs = [
        [6, 2, 9, 4, 7, 1],
        [6, 2, 9, 4, 7],
      ];
      runs.forEach((values, run) => {
        const head = makeNodes(values)[0];
        const label = `${values.length} nodes`;
        let slow: Node = head;
        let fast: Node | null = head;
        film.add(
          run === 0
            ? "Two walkers start at the head. Each round, slow moves one node and fast moves two, so fast always has covered twice as much of the list as slow."
            : `Now an odd count, ${values.length} nodes. Both walkers start at the head again.`,
          draw(head, { label, at: { slow, fast }, paint: [toned([fast], "cool"), toned([slow], "lit")] }),
        );
        let round = 0;
        while (fast && fast.next) {
          slow = slow.next as Node;
          fast = fast.next.next;
          round++;
          const move = !fast
            ? "fast jumps two nodes, past the last one and onto None, so the walk stops."
            : !fast.next
              ? `fast jumps two nodes to ${fast.val}. That is the last node, with nothing after it, so the walk stops.`
              : `fast jumps two nodes to ${fast.val}.`;
          film.add(
            `Round ${round}: slow moves to ${slow.val}, and ${move}`,
            draw(head, { label, at: { slow, fast }, paint: [toned([fast], "cool"), toned([slow], "lit")] }),
          );
        }
        const answer = vals(follow(slow));
        film.add(
          `The fast walker went twice as far as slow, so slow is halfway, on ${slow.val}${run === 0 ? ", the second of the two middle nodes" : ""}. Return that node. The game displays it as ${show(answer)}.`,
          draw(head, { label, at: { slow, fast }, paint: [toned(follow(slow), "good")] }),
          text("answer", show(answer), "good"),
        );
      });
      return film.frames;
    },
  },

  {
    id: "merge-two-sorted-lists",
    tier: 2,
    table: "linked-lists",
    prep: ["classes", "linked-lists", "loops", "big-o"],
    io: { args: ["linked", "linked"], result: "linked" },
    title: "Merge Two Sorted Lists",
    blurb: "Combine two sorted chains into one sorted chain.",
    fn: "merge_two_lists",
    starter: `${NODE_SHAPE}
def merge_two_lists(a, b):
    # Return the head of one sorted list holding every node of a and b.
    pass
`,
    statement: `\`a\` and \`b\` are the heads of two singly linked lists. Each list is sorted from smallest to largest, and either one may be empty, which means it arrives as \`None\`.

Combine them into one list, sorted from smallest to largest, that holds every node from both lists. Return the head of that list.

- Values can repeat, inside one list and across the two. Equal values may come in either order, since they look the same in the answer.
- If both lists are empty, return \`None\`.

The game writes a linked list in square brackets, like \`[1, 4, 9]\`. That is only how lists are displayed. Your function receives two head nodes and returns one head node, and the game follows the links from it to show your answer.`,
    examples: [
      { call: "merge_two_lists([1, 4, 9], [2, 3, 10])", result: "[1, 2, 3, 4, 9, 10]" },
      { call: "merge_two_lists([], [0, 6])", result: "[0, 6]", why: "The first list is empty, so the answer is the second list." },
      { call: "merge_two_lists([2, 7, 7], [7, 8])", result: "[2, 7, 7, 7, 8]", why: "All three 7s stay. Which list each one came from does not matter." },
    ],
    constraints: [
      "0 <= number of nodes in each list <= 40,000",
      "-100,000 <= val <= 100,000",
      "Both lists are sorted from smallest to largest.",
      "The longest lists are too long for code that calls itself once per node.",
    ],
    tests: [
      { args: [[1, 4, 9], [2, 3, 10]], expected: [1, 2, 3, 4, 9, 10], label: "the two lists take turns" },
      { args: [[], [0, 6]], expected: [0, 6], label: "the first list is empty" },
      { args: [[2, 7, 7], [7, 8]], expected: [2, 7, 7, 7, 8], label: "equal values in both lists" },
      { args: [[], []], expected: [], label: "both lists empty", hidden: true },
      { args: [[5, 11], []], expected: [5, 11], label: "the second list is empty", hidden: true },
      { args: [[1, 2, 3], [10, 11]], expected: [1, 2, 3, 10, 11], label: "one list entirely smaller", hidden: true },
      { args: [[-8, -2, 5], [-9, -2, 0]], expected: [-9, -8, -2, -2, 0, 5], label: "negative values", hidden: true },
      {
        argsPy: "(list(range(0, 80000, 2)), list(range(1, 80000, 2)))",
        expectedPy: "list(range(80000))",
        label: "40,000 nodes each, taking turns",
        hidden: true,
      },
      {
        argsPy: "(list(range(40000, 80000)), list(range(40000)))",
        expectedPy: "list(range(80000))",
        label: "40,000 nodes each, the second list entirely smaller",
        hidden: true,
      },
    ],
    parSeconds: 420,
    pattern: "linkedlist",
    hints: {
      nudge: "The smallest node of all is at the front of one of the two lists. Once you have taken it, the same is true of what is left.",
      blueprint: [
        "Make a placeholder node for the answer to hang from, and a name, tail, for the last node of the answer so far. tail starts on the placeholder, so the first real node needs no special case.",
        "While both lists still have nodes, compare the values at their fronts.",
        "Link the smaller front node after tail, move that list's front forward one node, and move tail onto the node you linked. On a tie, either one is fine.",
        "When one list runs out, link the whole rest of the other list after tail in one step. It is already sorted.",
        "Return the node after the placeholder.",
      ],
    },
    debrief: {
      summary:
        "Both lists are sorted, so the next node of the answer is always one of the two front nodes. Taking the smaller front and moving on builds the answer in one pass, and when one list runs out, the other's leftovers are already in order and attach in one step. The placeholder node means the first node of the answer is handled like every other.",
      time: "O(n + m)",
      space: "O(1)",
      interviewTip:
        "Mention the placeholder, often called a dummy head, before you code. It is the detail interviewers look for, because it removes the special case for the first node. Say that you relink the nodes you were given, so the extra memory is constant. A recursive merge is shorter to write, but it makes one call per node, which is O(n + m) memory and too deep for Python on long lists.",
    },
    demo: () => {
      const film = new Film();
      const a = [1, 4, 9];
      const b = [2, 3, 10];
      const merged = [...a, ...b].sort((x, y) => x - y);
      film.add(
        "You get the heads of two linked lists. Each one is already sorted from smallest to largest.",
        chain(a, { label: "a", pointers: { head: 0 } }),
        chain(b, { label: "b", pointers: { head: 0 } }),
      );
      film.add(
        "Return one list, also sorted from smallest to largest, that holds every node from both.",
        chain(a, { label: "a", pointers: { head: 0 } }),
        chain(b, { label: "b", pointers: { head: 0 } }),
        chain(merged, { label: "the answer", pointers: { head: 0 }, tones: tone(span(0, merged.length - 1), "good") }),
      );
      film.add(
        `Every node appears exactly once: ${a.length} from a and ${b.length} from b make ${merged.length}. Nothing is dropped and nothing is added.`,
        chain(merged, { label: "the answer", pointers: { head: 0 }, tones: tone(span(0, merged.length - 1), "good") }),
        text("answer", show(merged), "good"),
      );
      film.add(
        "Either list can be empty. An empty list arrives as None, and then the answer is the other list as it is.",
        chain([], { label: "a", pointers: { head: 0 } }),
        chain([0, 6], { label: "b", pointers: { head: 0 } }),
        text("answer", "[0, 6]", "good"),
      );
      const tiedA = [2, 7, 7];
      const tiedB = [7, 8];
      const tied = [...tiedA, ...tiedB].sort((x, y) => x - y);
      const sevens = tied.flatMap((v, i) => (v === 7 ? [i] : []));
      film.add(
        "Values can repeat, inside one list and across both. All three 7s stay in the answer, in any order, since they look the same.",
        chain(tiedA, { label: "a", pointers: { head: 0 } }),
        chain(tiedB, { label: "b", pointers: { head: 0 } }),
        chain(tied, { label: "the answer", pointers: { head: 0 }, tones: tone(sevens, "lit") }),
      );
      film.add(
        "If both lists are empty, there is nothing to merge. Return None, which the game shows as [].",
        chain([], { label: "a", pointers: { head: 0 } }),
        chain([], { label: "b", pointers: { head: 0 } }),
        text("answer", "[]", "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      let a: Node | null = makeNodes([1, 4, 9])[0];
      let b: Node | null = makeNodes([2, 3, 10])[0];
      const start: Node = { val: 0, next: null };
      let tail = start;
      const name = (node: Node) => (node === start ? "start" : node.val);
      const answerSoFar = (paint: [Node[], Tone][] = []) =>
        draw(start, { label: "answer so far", name, at: { tail }, stop: tail.next, paint });
      film.add(
        "Make a placeholder node, start, for the answer to hang from. tail marks the last node of the answer so far. a and b mark the front of each list.",
        draw(a, { label: "list a", at: { a } }),
        draw(b, { label: "list b", at: { b } }),
        answerSoFar(),
      );
      const taken: Node[] = [];
      while (a && b) {
        const fromA = a.val <= b.val;
        const pick: Node = fromA ? a : b;
        const tie = a.val === b.val ? " They are equal, so either one works." : "";
        film.add(
          `Compare the two fronts: ${a.val} and ${b.val}. ${pick.val} is the smaller, so it comes next.${tie}`,
          draw(a, { label: "list a", at: { a }, paint: [toned([a], fromA ? "good" : "lit")] }),
          draw(b, { label: "list b", at: { b }, paint: [toned([b], fromA ? "lit" : "good")] }),
          answerSoFar([toned(taken, "good")]),
        );
        tail.next = pick;
        if (fromA) a = a.next;
        else b = b.next;
        tail = pick;
        taken.push(pick);
        const front = fromA ? a : b;
        film.add(
          `Link ${pick.val} after tail, then move tail onto it. List ${fromA ? "a" : "b"} moves its front forward to ${front ? front.val : "None"}.`,
          draw(a, { label: "list a", at: { a } }),
          draw(b, { label: "list b", at: { b } }),
          answerSoFar([toned(taken, "good"), toned([pick], "lit")]),
        );
      }
      const rest = a ?? b;
      tail.next = rest;
      const restNodes = follow(rest);
      film.add(
        `List ${a ? "b" : "a"} is used up. What is left of list ${a ? "a" : "b"} is already sorted, so link all of it after tail in one step: ${vals(restNodes).join(", ")}.`,
        draw(a, { label: "list a", at: { a } }),
        draw(b, { label: "list b", at: { b } }),
        draw(start, { label: "answer", name, at: { tail }, paint: [toned(taken, "good"), toned(restNodes, "lit")] }),
      );
      const answer = vals(follow(start.next));
      film.add(
        `Return the node after start, not start itself. The answer is ${show(answer)}.`,
        draw(start.next, { label: "answer", at: { head: start.next }, paint: [toned(follow(start.next), "good")] }),
        text("answer", show(answer), "good"),
      );
      return film.frames;
    },
  },

  {
    id: "linked-list-cycle",
    tier: 3,
    table: "linked-lists",
    prep: ["classes", "linked-lists", "big-o"],
    io: { args: ["linked-cycle"] },
    title: "Does the List Loop?",
    blurb: "Find out whether following the links ever brings you back to a node you have passed.",
    fn: "has_cycle",
    starter: `${NODE_SHAPE}
def has_cycle(head):
    # Return True if following the links goes round forever, False if it reaches None.
    pass
`,
    statement: `\`head\` is the first node of a singly linked list, or \`None\` if the list is empty. Following the \`next\` links from the head normally ends at \`None\`. In some lists, though, the last node links back to an earlier node instead, so following the links goes round the same nodes forever.

Return \`True\` if the list has a loop like that, and \`False\` if following the links reaches \`None\`.

The tests write each list as a pair: first its values in order, then the position of the node that the last node links back to. Positions count from zero, and \`-1\` means the last node links to \`None\`.

- \`[[5, 8, 1, 6], 1]\` is 5, 8, 1, 6, with the 6 linking back to the 8 at position 1. It has a loop.
- \`[[5, 8, 1, 6], -1]\` is the same values ending at \`None\`. No loop.

Your function receives only the head node. It never sees the position number, so it has to find out by following the links.

Values can repeat. Two nodes that hold the same value are still two different nodes.`,
    examples: [
      { call: "has_cycle([[5, 8, 1, 6], 1])", result: "True", why: "After 6 the links lead back to 8, then 1, then 6 again, and never reach None." },
      { call: "has_cycle([[5, 8, 1, 6], -1])", result: "False", why: "The links run 5, 8, 1, 6 and then reach None." },
      { call: "has_cycle([[9], 0])", result: "True", why: "A single node that links to itself is a loop." },
    ],
    constraints: [
      "0 <= number of nodes <= 60,000",
      "The position is -1, or a real position in the list.",
      "Values can repeat.",
      "Return a real boolean, True or False.",
    ],
    tests: [
      { args: [[[5, 8, 1, 6], 1]], expected: true, label: "the last node links back to the second" },
      { args: [[[5, 8, 1, 6], -1]], expected: false, label: "the same values with no loop" },
      { args: [[[9], 0]], expected: true, label: "one node linked to itself" },
      { args: [[[], -1]], expected: false, label: "an empty list", hidden: true },
      { args: [[[9], -1]], expected: false, label: "one node, no loop", hidden: true },
      { args: [[[2, 2, 2, 2], -1]], expected: false, label: "repeated values, no loop", hidden: true },
      { args: [[[4, 7], 0]], expected: true, label: "two nodes, back to the head", hidden: true },
      { args: [[[3, 1, 4, 1, 5, 9], 5]], expected: true, label: "the last node links to itself", hidden: true },
      { argsPy: "((list(range(60000)), 0),)", expected: true, label: "60,000 nodes in one big loop", hidden: true },
      { argsPy: "(([3, 1, 4, 1, 5] * 12000, -1),)", expected: false, label: "60,000 nodes with repeated values, no loop", hidden: true },
    ],
    parSeconds: 540,
    pattern: "linkedlist",
    hints: {
      nudge: "Remembering every node you pass works, but that memory grows with the list. Picture two runners, one faster than the other: on a straight road the fast one finishes, but on a circular track, what has to happen?",
      blueprint: [
        "Start two names at the head: slow and fast.",
        "Each round, move slow forward one node and fast forward two nodes.",
        "Before fast moves, check that fast and fast.next both exist. If either is None, the list has an end. Return False.",
        "After each move, check whether slow and fast are now the same node. Compare the nodes themselves with is, not their values. If they are the same, fast has come round the loop and caught slow. Return True.",
        "Inside a loop, fast gains exactly one node on slow each round, so it cannot jump over slow. They meet before slow finishes one trip round the loop.",
      ],
    },
    debrief: {
      summary:
        "Without a loop, the fast walker reaches None and the walk stops. With a loop, both walkers end up circling it, and each round the gap between them shrinks by exactly one node, so fast lands on slow instead of skipping past it. A set of the nodes you have visited also works in O(n) time, but it needs memory for every node, while the two walkers need two names.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "It is fine to give the set version first, then offer the two-walker version when the interviewer asks about memory; that is the answer they are waiting for. Store or compare nodes, never values, since two nodes can hold the same number. A common follow-up asks where the loop starts: after the walkers meet, move one back to the head and step both one node at a time. They meet again at the first node of the loop.",
    },
    demo: () => {
      const film = new Film();
      const values = [5, 8, 1, 6];
      const loopTo = 1;
      const last = values.length - 1;
      const looped = makeNodes(values, loopTo);
      const walked = vals(follow(looped[0], null, 9));
      film.add(
        `A linked list normally ends. Follow the links from the head and you reach None after ${values[last]}. This list has no loop.`,
        chain(values, { label: "no loop", pointers: { head: 0 } }),
        text("answer", "False"),
      );
      film.add(
        `In this list the last node, ${values[last]}, links back to ${values[loopTo]} instead of to None.`,
        chain(values, { label: "a loop", pointers: { head: 0 }, loopTo, tones: { [loopTo]: "lit", [last]: "lit" } }),
        text("answer", "True", "good"),
      );
      film.add(
        "Following the links from the head, the same nodes come round again and again. The walk never reaches None.",
        chain(values, { label: "a loop", pointers: { head: 0 }, loopTo, tones: tone(span(loopTo, last), "lit") }),
        text("following the links", `${walked.join(", ")}, ...`),
      );
      film.add(
        `The tests write this list as a pair: the values, then the position the last node links back to. Positions count from zero, so ${loopTo} means the ${values[loopTo]}.`,
        chain(values, { label: "a loop", loopTo }),
        text("written as", `[${show(values)}, ${loopTo}]`),
      );
      film.add(
        "A position of -1 means the last node links to None, so there is no loop.",
        chain(values, { label: "no loop" }),
        text("written as", `[${show(values)}, -1]`),
        text("answer", "False"),
      );
      film.add(
        `Your function receives only the head, the node holding ${values[0]}. It never sees the position, so it has to find out by following links.`,
        chain(values, { label: "what your function receives", pointers: { head: 0 }, loopTo, tones: { 0: "lit" } }),
      );
      film.add(
        "Values can repeat. These are four different nodes that each hold 2, and the last one links to None, so there is no loop.",
        chain([2, 2, 2, 2], { label: "repeated values", pointers: { head: 0 } }),
        text("answer", "False"),
      );
      film.add(
        "A single node can link to itself. That is a loop too.",
        chain([9], { label: "one node", pointers: { head: 0 }, loopTo: 0, tones: { 0: "lit" } }),
        text("answer", "True", "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const runs: { values: number[]; loopTo: number }[] = [
        { values: [4, 7, 2, 9, 5, 3], loopTo: 2 },
        { values: [4, 7, 2, 9, 5], loopTo: -1 },
      ];
      runs.forEach(({ values, loopTo }, run) => {
        const nodes = makeNodes(values, loopTo);
        const loopSize = loopTo >= 0 ? values.length - loopTo : 0;
        const where = (node: Node | null) => (node ? nodes.indexOf(node) : values.length);
        const label = loopTo >= 0 ? "a list with a loop" : "a list with an end";
        const picture = (slow: Node, fast: Node | null, met = false) =>
          chain(values, {
            label,
            pointers: { slow: where(slow), fast: where(fast) },
            ...(loopTo >= 0 ? { loopTo } : {}),
            tones: met ? { [where(slow)]: "good" } : { ...(fast ? { [where(fast)]: "cool" as const } : {}), [where(slow)]: "lit" },
          });
        /** How many nodes fast trails slow by, going round the loop, or -1 if one of them is not in it yet. */
        const gap = (slow: Node, fast: Node) => {
          const s = where(slow) - loopTo;
          const f = where(fast) - loopTo;
          return loopTo < 0 || s < 0 || f < 0 ? -1 : (((s - f) % loopSize) + loopSize) % loopSize;
        };
        const gapText = (slow: Node, fast: Node) => {
          const g = gap(slow, fast);
          return text("fast trails slow round the loop by", g < 0 ? "slow is not in the loop yet" : `${g} node${g === 1 ? "" : "s"}`, g === 0 ? "good" : undefined);
        };
        let slow: Node = nodes[0];
        let fast: Node | null = nodes[0];
        film.add(
          run === 0
            ? "Send two walkers from the head. Each round, slow moves one node and fast moves two. If the list has an end, fast reaches None first."
            : "Now a list with an end. The same two walkers start at the head.",
          picture(slow, fast),
          ...(run === 0 ? [gapText(slow, nodes[0])] : []),
        );
        let round = 0;
        let lastGap = -1;
        while (fast && fast.next) {
          slow = slow.next as Node;
          fast = fast.next.next as Node | null;
          round++;
          if (fast === slow) {
            film.add(
              `Round ${round}: slow moves to ${slow.val}, and fast moves two nodes and lands on the same node. The gap has closed to zero.`,
              picture(slow, fast, true),
              gapText(slow, fast),
            );
            film.add(
              "The walkers met. On a list with an end, fast stays ahead until it reaches None, so only a loop can bring it round to slow. Return True. Check this with is: compare the nodes, not their values.",
              picture(slow, fast, true),
              text("answer", "True", "good"),
            );
            break;
          }
          const g = fast ? gap(slow, fast) : -1;
          const note =
            !fast
              ? " That steps off the end of the list."
              : !fast.next
                ? " That is the last node, and the node after it is None."
                : g >= 0 && lastGap < 0
                  ? ` Both walkers are inside the loop now. Going round it, fast is ${g} node${g === 1 ? "" : "s"} behind slow.`
                  : g >= 0
                    ? ` Going round, fast has gained one node on slow. The gap is now ${g}, and it can only shrink by one each round, so fast cannot jump past slow.`
                    : "";
          lastGap = g;
          film.add(
            `Round ${round}: slow moves to ${slow.val}, and fast moves two nodes to ${fast ? fast.val : "None"}.${note}`,
            picture(slow, fast),
            ...(run === 0 && fast ? [gapText(slow, fast)] : []),
          );
        }
        if (!fast || !fast.next) {
          film.add(
            "Now fast cannot take two more steps, because the list ends. A list with an end has no loop. Return False.",
            picture(slow, fast),
            text("answer", "False", "hot"),
          );
        }
      });
      return film.frames;
    },
  },

  {
    id: "reorder-list",
    tier: 4,
    table: "linked-lists",
    prep: ["classes", "linked-lists", "big-o"],
    io: { args: ["linked"], result: "linked" },
    title: "Fold a Linked List",
    blurb: "Rearrange a chain so it alternates between its front and its back.",
    fn: "reorder_list",
    starter: `${NODE_SHAPE}
def reorder_list(head):
    # Rearrange the nodes as first, last, second, second to last, ... and return the head.
    pass
`,
    statement: `\`head\` is the first node of a singly linked list, or \`None\` if the list is empty. Rearrange the nodes into this order: the first node, then the last, then the second, then the second to last, and so on, taking turns from the front and the back until every node has been used once. Return the head of the rearranged list. It is the same node you were given, because the first node stays first.

Counting positions from zero, a list of 6 nodes ends up in the order 0, 5, 1, 4, 2, 3. A list of 5 nodes ends up as 0, 4, 1, 3, 2: the middle node has no partner, so it comes last.

The game writes a linked list in square brackets, like \`[10, 20, 30, 40, 50, 60]\`. That is only how lists are displayed. Your function receives the head node and returns a node, and the game follows the links from it to show your answer.

The lists get long: up to 60,000 nodes.`,
    examples: [
      { call: "reorder_list([10, 20, 30, 40, 50, 60])", result: "[10, 60, 20, 50, 30, 40]", why: "First, last, second, second to last, third, third to last." },
      { call: "reorder_list([3, 8, 6, 1, 7])", result: "[3, 7, 8, 1, 6]", why: "With an odd count, the middle node, 6, comes last." },
      { call: "reorder_list([4])", result: "[4]" },
    ],
    constraints: [
      "0 <= number of nodes <= 60,000",
      "-100,000 <= val <= 100,000",
      "The longest lists are too long for code that calls itself once per node.",
    ],
    tests: [
      { args: [[10, 20, 30, 40, 50, 60]], expected: [10, 60, 20, 50, 30, 40], label: "an even count" },
      { args: [[3, 8, 6, 1, 7]], expected: [3, 7, 8, 1, 6], label: "an odd count: the middle goes last" },
      { args: [[4]], expected: [4], label: "a single node" },
      { args: [[]], expected: [], label: "an empty list", hidden: true },
      { args: [[9, 2]], expected: [9, 2], label: "two nodes stay as they are", hidden: true },
      { args: [[5, 6, 7]], expected: [5, 7, 6], label: "three nodes", hidden: true },
      { args: [[1, 1, 2, 2, 1]], expected: [1, 1, 1, 2, 2], label: "repeated values", hidden: true },
      { args: [[-5, 0, 5, -10]], expected: [-5, -10, 0, 5], label: "negative values", hidden: true },
      {
        argsPy: "(list(range(60000)),)",
        expectedPy: "[v for pair in zip(range(30000), range(59999, 29999, -1)) for v in pair]",
        label: "60,000 nodes",
        hidden: true,
      },
      {
        argsPy: "(list(range(60001)),)",
        expectedPy: "[v for pair in zip(range(30000), range(60000, 30000, -1)) for v in pair] + [30000]",
        label: "60,001 nodes, an odd count",
        hidden: true,
      },
    ],
    parSeconds: 960,
    pattern: "linkedlist",
    hints: {
      nudge: "The nodes you need from the back come in the reverse of their order in the list, and a singly linked list only runs forward. Could you break this into smaller list jobs you have already done on this table?",
      blueprint: [
        "Find the end of the front half with a slow and a fast walker. Keep going only while fast.next and fast.next.next both exist, so slow stops on the first middle and the front half keeps the extra node on an odd count.",
        "Cut the list in two: the back half starts at slow.next. Then set slow.next to None.",
        "Reverse the back half, turning its links around the same way as in Reverse a Linked List.",
        "Weave the halves: a node from the front, then a node from the reversed back, and repeat. Save both nodes' next links before you change them.",
        "Stop when the back half runs out. The front half is the same length or one node longer, so its last node is already in place. Return the original head.",
      ],
    },
    debrief: {
      summary:
        "The answer reads the front half forward and the back half backward, taking turns. A singly linked list cannot be read backward, so you reverse the back half in place, and then the weave is a merge that alternates instead of comparing values. Each of the three steps is one pass, and none needs more than a few names.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "Say the three steps before writing any code: find the middle, reverse the back half, weave. Then write each one as a small helper. Interviewers like seeing a hard problem broken into problems you already know, and helpers are easier to trace out loud. Expect a question about which middle you stop on; trace a two-node and a three-node list to show your choice works. Putting the nodes in a Python list makes the weave shorter to write but costs O(n) memory, and interviewers usually ask you to remove it.",
    },
    demo: () => {
      const film = new Film();
      const ordinal = ["first", "second", "third", "fourth", "fifth"];
      const values = [10, 20, 30, 40, 50, 60];
      const n = values.length;
      film.add(
        "You get a linked list. Rearrange its nodes so they take turns: one from the front, then one from the back.",
        chain(values, { label: "the list you get", pointers: { head: 0 } }),
      );
      const order: number[] = [];
      for (let lo = 0, hi = n - 1; lo <= hi; lo++, hi--) {
        order.push(lo);
        if (lo !== hi) order.push(hi);
        const placed = order.map((i) => values[i]);
        film.add(
          lo === 0
            ? `First the first node, ${values[lo]}, then the last node, ${values[hi]}.`
            : `Then the ${ordinal[lo]} node, ${values[lo]}, and the ${ordinal[lo]} to last, ${values[hi]}.`,
          chain(values, { label: "the list you get", tones: { ...tone(order, "dim"), [lo]: "lit", [hi]: "lit" } }),
          chain(placed, { label: "the new order", tones: { ...tone(span(0, placed.length - 1), "good") } }),
        );
      }
      const answer = order.map((i) => values[i]);
      film.add(
        `Every node is used once. Return the head, which is still the node holding ${values[0]}, because the first node stays first.`,
        chain(answer, { label: "the answer", pointers: { head: 0 }, tones: tone(span(0, n - 1), "good") }),
        text("answer", show(answer), "good"),
      );
      const odd = [3, 8, 6, 1, 7];
      const oddOrder: number[] = [];
      for (let lo = 0, hi = odd.length - 1; lo <= hi; lo++, hi--) {
        oddOrder.push(lo);
        if (lo !== hi) oddOrder.push(hi);
      }
      const mid = Math.floor(odd.length / 2);
      const oddAnswer = oddOrder.map((i) => odd[i]);
      film.add(
        `With an odd count, the middle node, ${odd[mid]}, has no partner from the other end. It comes last.`,
        chain(odd, { label: "the list you get", pointers: { head: 0 }, tones: { [mid]: "lit" } }),
        chain(oddAnswer, { label: "the answer", pointers: { head: 0 }, tones: { ...tone(span(0, odd.length - 1), "good"), [odd.length - 1]: "lit" } }),
      );
      film.add(
        "A list with one or two nodes is already in this order, and an empty list stays None.",
        chain([9, 2], { label: "two nodes", pointers: { head: 0 }, tones: { 0: "good", 1: "good" } }),
        text("answer", "[9, 2]", "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const nodes = makeNodes([10, 20, 30, 40, 50, 60]);
      const head = nodes[0];
      const half = Math.ceil(nodes.length / 2);
      film.add(
        "The answer reads the front half forward and the back half backward, taking turns. That splits into three jobs: find the middle, reverse the back half, then weave the two halves together.",
        draw(head, { label: "the list", at: {}, paint: [toned(nodes.slice(0, half), "cool"), toned(nodes.slice(half), "lit")] }),
      );

      // Step 1: slow stops on the last node of the front half.
      let slow: Node = head;
      let fast: Node = head;
      film.add(
        "Step 1: find the end of the front half. Each round the slow walker moves one node and the fast walker two, until fast has fewer than two nodes ahead of it.",
        draw(head, { label: "the list", at: { slow, fast }, paint: [toned([fast], "cool"), toned([slow], "lit")] }),
      );
      let round = 0;
      while (fast.next && fast.next.next) {
        slow = slow.next as Node;
        fast = fast.next.next;
        round++;
        const stop =
          fast.next && fast.next.next
            ? ""
            : ` Now fast has ${fast.next ? "only one node" : "nothing"} after it, so stop. slow is on the last node of the front half.`;
        film.add(
          `Round ${round}: slow moves to ${slow.val}, and fast moves to ${fast.val}.${stop}`,
          draw(head, { label: "the list", at: { slow, fast }, paint: [toned([fast], "cool"), toned([slow], "lit")] }),
        );
      }

      // Step 2: cut.
      const back = slow.next as Node;
      slow.next = null;
      const front = follow(head);
      film.add(
        `Step 2: cut the list after ${slow.val}. The back half starts at ${back.val}, and ${slow.val} now links to None.`,
        draw(head, { label: "front half", at: {}, paint: [toned(front, "cool")] }),
        draw(back, { label: "back half", at: {}, paint: [toned(follow(back), "lit")] }),
      );

      // Step 3: reverse the back half.
      let prev: Node | null = null;
      let curr: Node | null = back;
      while (curr) {
        const next: Node | null = curr.next;
        const was: Node | null = prev;
        curr.next = prev;
        prev = curr;
        curr = next;
        film.add(
          `${was ? "" : "Step 3: reverse the back half, as in Reverse a Linked List. "}Turn ${prev.val}'s link around to point at ${was ? was.val : "None"}.${curr ? "" : ` The back half now reads ${vals(follow(prev)).join(", ")}.`}`,
          draw(head, { label: "front half", at: {}, paint: [toned(front, "cool")] }),
          draw(prev, { label: "back half, reversed so far", at: { prev }, paint: [toned(follow(prev), "good")] }),
          draw(curr, { label: "back half, still to reverse", at: { curr }, paint: [toned(follow(curr), "lit")] }),
        );
      }

      // Step 4: weave.
      let first: Node | null = head;
      let second: Node | null = prev;
      const woven: Node[] = [];
      while (first && second) {
        const firstNext: Node | null = first.next;
        const secondNext: Node | null = second.next;
        first.next = second;
        second.next = firstNext;
        woven.push(first, second);
        film.add(
          `${woven.length === 2 ? "Step 4: weave, taking one node from each half in turn. " : ""}Link ${first.val} to ${second.val}, and ${second.val} to ${firstNext ? firstNext.val : "None"}, the node that came after ${first.val}. Then move both walkers on.`,
          draw(head, { label: "the list from head", at: { first: firstNext }, paint: [toned(woven, "good")] }),
          draw(secondNext, { label: "back half, still to weave", at: { second: secondNext }, paint: [toned(follow(secondNext), "lit")] }),
        );
        first = firstNext;
        second = secondNext;
      }
      const answer = vals(follow(head));
      film.add(
        `The back half is used up, and every node is in place. Return head, still the node holding ${head.val}. The list reads ${show(answer)}.`,
        draw(head, { label: "the answer", at: { head }, paint: [toned(follow(head), "good")] }),
        text("answer", show(answer), "good"),
      );
      return film.frames;
    },
  },

  {
    id: "reverse-k-group",
    tier: 5,
    table: "linked-lists",
    prep: ["classes", "linked-lists", "big-o", "recursion"],
    io: { args: ["linked", "plain"], result: "linked" },
    title: "Reverse in Groups",
    blurb: "Flip a chain's nodes in blocks of a set size, leaving a short tail alone.",
    fn: "reverse_k_group",
    starter: `${NODE_SHAPE}
def reverse_k_group(head, k):
    # Return the head of the list with every full group of k nodes reversed.
    pass
`,
    statement: `\`head\` is the first node of a singly linked list, or \`None\` if the list is empty, and \`k\` is a whole number of at least 1. Split the list into groups of \`k\` nodes, counting from the front. Reverse the order of the nodes inside each full group, keep the groups in their places, and return the head of the result.

- If the last group has fewer than \`k\` nodes, leave it exactly as it is.
- With \`k\` equal to 1, nothing changes. With \`k\` equal to the length of the list, the whole list is reversed. With \`k\` larger than the length, nothing changes.

The game writes a linked list in square brackets, like \`[4, 9, 2, 7, 5, 8, 1, 6]\`. That is only how lists are displayed. Your function receives the head node and the number \`k\`, and returns a node; the game follows the links from it to show your answer.

The lists get long, up to 60,000 nodes, and \`k\` can be in the thousands.`,
    examples: [
      {
        call: "reverse_k_group([4, 9, 2, 7, 5, 8, 1, 6], 3)",
        result: "[2, 9, 4, 8, 5, 7, 1, 6]",
        why: "4, 9, 2 and 7, 5, 8 are full groups, so each is flipped. 1, 6 is a short group, so it stays.",
      },
      { call: "reverse_k_group([4, 9, 2, 7, 5, 8, 1, 6], 4)", result: "[7, 2, 9, 4, 6, 1, 8, 5]", why: "Two full groups of four, each flipped." },
      { call: "reverse_k_group([6, 1, 3], 5)", result: "[6, 1, 3]", why: "There is no full group of five, so nothing moves." },
    ],
    constraints: [
      "0 <= number of nodes <= 60,000",
      "1 <= k <= 60,000",
      "-100,000 <= val <= 100,000",
      "The longest lists are too long for code that calls itself once per node, or once per group when k is small.",
    ],
    tests: [
      { args: [[4, 9, 2, 7, 5, 8, 1, 6], 3], expected: [2, 9, 4, 8, 5, 7, 1, 6], label: "groups of 3 with a short group left over" },
      { args: [[4, 9, 2, 7, 5, 8, 1, 6], 4], expected: [7, 2, 9, 4, 6, 1, 8, 5], label: "two full groups of 4" },
      { args: [[6, 1, 3], 5], expected: [6, 1, 3], label: "k is longer than the list" },
      { args: [[], 2], expected: [], label: "an empty list", hidden: true },
      { args: [[5, 3, 8], 1], expected: [5, 3, 8], label: "groups of one change nothing", hidden: true },
      { args: [[5, 3, 8, 2], 4], expected: [2, 8, 3, 5], label: "one group covers the whole list", hidden: true },
      { args: [[1, 2, 3, 4, 5], 2], expected: [2, 1, 4, 3, 5], label: "pairs, with one node left over", hidden: true },
      { args: [[0, -2, -2, 7, 0, 3], 3], expected: [-2, -2, 0, 3, 0, 7], label: "repeated and negative values, nothing left over", hidden: true },
      {
        argsPy: "(list(range(60000)), 7)",
        expectedPy: "[v for g in range(0, 59997, 7) for v in range(g + 6, g - 1, -1)] + [59997, 59998, 59999]",
        label: "60,000 nodes in groups of 7",
        hidden: true,
      },
      {
        argsPy: "(list(range(50000)), 1000)",
        expectedPy: "[v for g in range(0, 50000, 1000) for v in range(g + 999, g - 1, -1)]",
        label: "50,000 nodes in groups of 1,000",
        hidden: true,
      },
    ],
    parSeconds: 1320,
    pattern: "linkedlist",
    hints: {
      nudge: "Deal with one group at a time. Before you flip a group, make sure it really has k nodes, and keep hold of the node right before it and the node right after it, because both ends need reconnecting.",
      blueprint: [
        "Put a placeholder node in front of the head. Call the node right before the next group the anchor. It starts on the placeholder.",
        "From the anchor, step k nodes ahead. If you reach None first, the rest is a short group: return the node after the placeholder.",
        "Remember the node after the group. Flip the group's links with the usual loop, but start prev on that node instead of on None, so the group's old first node ends up linked to the rest of the list.",
        "Link the anchor to the group's old last node, which now leads the group. The old first node is now the group's last node, so it becomes the anchor for the next group.",
        "Repeat from the second step.",
      ],
    },
    debrief: {
      summary:
        "Each group is a small Reverse a Linked List with two extra links to fix: the node before the group must point at the group's new front, and the group's new end must point at whatever follows the group. Counting k nodes ahead before changing anything is what keeps a short final group untouched. Every node is counted once and flipped at most once.",
      time: "O(n)",
      space: "O(1)",
      interviewTip:
        "Name the four nodes you track before you write anything: the anchor before the group, the group's first and last nodes, and the node after it. Most bugs here are a lost link at a group boundary, so trace two groups on paper, not one. Many people write the recursive version first; say that it makes one call per group, which is O(n / k) memory, and offer the loop for constant memory.",
    },
    demo: () => {
      const film = new Film();
      /** The expected answer, worked out on a plain array. */
      const flipGroups = (values: number[], k: number) => {
        const out: number[] = [];
        for (let i = 0; i < values.length; i += k) {
          const group = values.slice(i, i + k);
          out.push(...(group.length === k ? group.reverse() : group));
        }
        return out;
      };
      /** Full groups take turns between two tones; a short group is dimmed. */
      const groupTones = (n: number, k: number) => {
        const tones: Record<number, Tone> = {};
        for (let i = 0; i < n; i++) {
          const g = Math.floor(i / k);
          tones[i] = (g + 1) * k > n ? "dim" : g % 2 === 0 ? "lit" : "cool";
        }
        return tones;
      };
      const values = [4, 9, 2, 7, 5, 8, 1, 6];
      const n = values.length;
      const k = 3;
      const full = Math.floor(n / k);
      const answer = flipGroups(values, k);
      film.add(
        `You get a linked list and a group size, k. Here k is ${k}.`,
        chain(values, { label: "the list you get", pointers: { head: 0 } }),
        text("k", k),
      );
      const words = ["no", "one", "two", "three", "four", "five"];
      film.add(
        `Count off groups of ${k} from the front. The first ${words[full]} groups are full. The last group has only ${words[n - full * k]} nodes.`,
        chain(values, { label: "the list you get", pointers: { head: 0 }, tones: groupTones(n, k) }),
        text("k", k),
      );
      film.add(
        "Inside each full group the nodes now run in reverse. The groups themselves stay in their places.",
        chain(values, { label: "the list you get", tones: groupTones(n, k) }),
        chain(answer, { label: "the answer", pointers: { head: 0 }, tones: groupTones(n, k) }),
        text("k", k),
      );
      film.add(
        `The short group at the end, ${values.slice(full * k).join(" and ")}, has fewer than ${k} nodes, so it stays exactly as it is.`,
        chain(answer, { label: "the answer", pointers: { head: 0 }, tones: { ...tone(span(0, full * k - 1), "good"), ...tone(span(full * k, n - 1), "lit") } }),
        text("answer", show(answer), "good"),
      );
      const k4 = 4;
      film.add(
        `With k = ${k4} the same list makes ${words[n / k4]} full groups and nothing is left over, so both groups are flipped.`,
        chain(values, { label: "the list you get", tones: groupTones(n, k4) }),
        chain(flipGroups(values, k4), { label: "the answer", pointers: { head: 0 }, tones: groupTones(n, k4) }),
        text("k", k4),
      );
      const small = [6, 1, 3];
      film.add(
        "If k is larger than the list, there is no full group at all, so nothing changes. The same is true when k is 1.",
        chain(small, { label: "the list you get", pointers: { head: 0 }, tones: tone(span(0, small.length - 1), "dim") }),
        text("k", 5),
        text("answer", show(flipGroups(small, 5)), "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const k = 3;
      const nodes = makeNodes([4, 9, 2, 7, 5, 8, 1, 6]);
      const start: Node = { val: 0, next: nodes[0] };
      const name = (node: Node) => (node === start ? "start" : node.val);
      const finished: Node[] = [];
      let anchor: Node = start;
      film.add(
        "Put a placeholder, start, in front of the head. The anchor marks the node right before the next group to flip, so it starts on the placeholder.",
        draw(start, { label: "the list", name, at: { anchor } }),
        text("k", k),
      );
      for (let group = 0; ; group++) {
        // Count k nodes ahead of the anchor.
        const members: Node[] = [];
        let last: Node | null = anchor;
        for (let i = 0; i < k && last; i++) {
          last = last.next;
          if (last) members.push(last);
        }
        if (!last) {
          film.add(
            `From the anchor, count ahead: ${vals(members).join(", ")}, then None. Only ${members.length} nodes are left, fewer than ${k}, so they stay as they are.`,
            draw(start, { label: "the list", name, at: { anchor }, paint: [toned(finished, "good"), toned(members, "dim")] }),
            text("k", k),
          );
          break;
        }
        const after: Node | null = last.next;
        film.add(
          `From the anchor, count ${k} nodes ahead: ${vals(members).join(", ")}. The group is full. Remember the node after it, ${after ? after.val : "None"}, as after.`,
          draw(start, { label: "the list", name, at: { anchor, after }, paint: [toned(finished, "good"), toned(members, "lit"), toned([after], "cool")] }),
          text("k", k),
        );

        // Flip the group. prev starts on `after`, so the group's new end is already joined to the rest.
        const first = anchor.next as Node;
        const rest = follow(after);
        let prev: Node | null = after;
        let curr: Node | null = first;
        while (curr && curr !== after) {
          const next: Node | null = curr.next;
          const was: Node | null = prev;
          curr.next = prev;
          prev = curr;
          curr = next;
          if (group > 0) continue;
          const flipped = follow(prev, after);
          const lead =
            flipped.length === 1
              ? `Flip the group with the usual loop, but start prev on after, not on None. Turning ${prev.val} around points it at ${was ? was.val : "None"}, so the group's new end already leads into the rest.`
              : `Turn ${prev.val} around to point at ${was ? was.val : "None"}.${curr === after ? " Now curr has reached after, so the group is flipped. The anchor, start, still links to the old first node." : ""}`;
          film.add(
            lead,
            draw(prev, { label: "flipped so far, then the rest", at: { prev }, paint: [toned(flipped, "good"), toned(rest, "dim")] }),
            curr === after
              ? text("still to flip", "nothing: curr has reached after")
              : draw(curr, { label: "still to flip, then the rest", at: { curr }, paint: [toned(follow(curr, after), "lit"), toned(rest, "dim")] }),
            text("anchor", "start"),
          );
        }
        anchor.next = last;
        anchor = first;
        finished.push(...members);
        film.add(
          group === 0
            ? `Link the anchor to ${last.val}, the group's new front. ${first.val}, the old front, is now the group's end and already links to ${after ? after.val : "None"}, so it becomes the anchor for the next group.`
            : `Flip this group the same way, link the anchor to ${last.val}, its new front, and move the anchor to ${first.val}, its new end.`,
          draw(start, { label: "the list", name, at: { anchor }, paint: [toned(finished, "good")] }),
          text("k", k),
        );
      }
      const answer = vals(follow(start.next));
      film.add(
        `Return the node after start, not start itself. The answer is ${show(answer)}.`,
        draw(start.next, { label: "the answer", at: { head: start.next }, paint: [toned(follow(start.next), "good")] }),
        text("answer", show(answer), "good"),
      );
      return film.frames;
    },
  },
];
