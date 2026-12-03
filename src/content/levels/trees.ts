import type { Level } from "../types";
import { Film, cells, dict, text, tone, tree } from "@/lib/viz";
import type { Tone } from "@/lib/viz";

/**
 * Side table: trees. Six levels on binary trees, from measuring a tree's depth
 * to finding the best path through it. Every level hands the player a root
 * TreeNode; tests write trees as level-order lists, null for a missing child.
 */

/** One slot of a level-order list: a value, or null for a missing child. */
type Slot = number | null;

/** A node read from a level-order list, kept for computing film frames. */
interface TNode {
  /** Position in the level-order list the tree was read from. */
  index: number;
  value: number;
  left: TNode | null;
  right: TNode | null;
  parent: TNode | null;
  depth: number;
  /** Positions in the list of this node's left and right child slots, or -1 past the end. */
  leftSlot: number;
  rightSlot: number;
}

/** Reads a level-order list the same way the Python harness does. */
function readTree(values: Slot[]): TNode | null {
  const first = values[0];
  if (values.length === 0 || first === null || first === undefined) return null;
  const make = (index: number, value: number, parent: TNode | null): TNode => ({
    index,
    value,
    left: null,
    right: null,
    parent,
    depth: parent ? parent.depth + 1 : 0,
    leftSlot: -1,
    rightSlot: -1,
  });
  const root = make(0, first, null);
  const queue: TNode[] = [root];
  let at = 1;
  for (let head = 0; head < queue.length && at < values.length; head++) {
    const node = queue[head];
    for (const side of ["left", "right"] as const) {
      if (at >= values.length) break;
      if (side === "left") node.leftSlot = at;
      else node.rightSlot = at;
      const value = values[at];
      if (value !== null) {
        const child = make(at, value, node);
        node[side] = child;
        queue.push(child);
      }
      at++;
    }
  }
  return root;
}

/** Writes a tree back as a level-order list, trailing nulls trimmed, and records where each node landed. */
function writeTree(root: TNode | null): { values: Slot[]; at: Map<TNode, number> } {
  const values: Slot[] = [];
  const at = new Map<TNode, number>();
  const queue: (TNode | null)[] = [root];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    if (node === null) {
      values.push(null);
      continue;
    }
    at.set(node, values.length);
    values.push(node.value);
    queue.push(node.left, node.right);
  }
  while (values.length > 0 && values[values.length - 1] === null) values.pop();
  return { values, at };
}

function preorder(node: TNode | null, out: TNode[] = []): TNode[] {
  if (node) {
    out.push(node);
    preorder(node.left, out);
    preorder(node.right, out);
  }
  return out;
}

function postorder(node: TNode | null, out: TNode[] = []): TNode[] {
  if (node) {
    postorder(node.left, out);
    postorder(node.right, out);
    out.push(node);
  }
  return out;
}

/** The tree's rows, top to bottom, each left to right. */
function rowsOf(root: TNode | null): TNode[][] {
  const rows: TNode[][] = [];
  let row = root ? [root] : [];
  while (row.length > 0) {
    rows.push(row);
    row = row.flatMap((node) => [node.left, node.right].filter((child): child is TNode => child !== null));
  }
  return rows;
}

/** A node, its parent, and so on up to the root. */
function upFrom(node: TNode): TNode[] {
  const out: TNode[] = [];
  for (let n: TNode | null = node; n; n = n.parent) out.push(n);
  return out;
}

const childrenOf = (node: TNode): TNode[] => [node.left, node.right].filter((child): child is TNode => child !== null);
const isLeaf = (node: TNode) => node.left === null && node.right === null;
const nodeWith = (root: TNode, value: number): TNode => preorder(root).find((n) => n.value === value)!;

/** Tone the given nodes by their position in the list they were read from. */
const toneNodes = (nodes: TNode[], t: Tone): Record<number, Tone> => tone(nodes.map((n) => n.index), t);

/** A level-order list the way Python prints it: [5, 2, None, 3]. */
const py = (values: Slot[]) => `[${values.map((v) => (v === null ? "None" : String(v))).join(", ")}]`;

/** A level-order list as cells, with None written out. */
const shown = (values: Slot[]) => values.map((v) => (v === null ? "None" : v));

/** A path or row read out in order: "5, 2, 3, 1". */
const seq = (nodes: TNode[]) => nodes.map((n) => n.value).join(", ");

/** "1", "1 and 9", "3, 14, and 21". */
function andList(items: (string | number)[]): string {
  if (items.length <= 1) return items.map(String).join("");
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

const NODE_COMMENT = `# A node looks like this. It is already defined for you.
# class TreeNode:
#     def __init__(self, val=0, left=None, right=None):
#         self.val = val
#         self.left = left
#         self.right = right
`;

/** How the game writes a tree, said once on every level because a player may open any level first. */
const TREE_FORMAT =
  "Trees are written here as a list in **level order**: the root first, then each row below it from left to right. `None` marks a missing child, and nothing is listed under a missing node. So `[4, 1, 6, None, 3]` is a root 4 with children 1 and 6, where 1 has only a right child, 3.";

const RECEIVES =
  "Your function receives the root `TreeNode`, or `None` for an empty tree, not a list. The list is only how the game writes trees down.";

const DEPTH_TREE: Slot[] = [5, 2, 8, null, 3, null, 9, 1];
const MIRROR_TREE: Slot[] = [5, 9, 2, 6, null, 4, 7];
const ROWS_TREE: Slot[] = [12, 5, 18, 3, null, 14, 21, null, 4];
const BST_GOOD: Slot[] = [50, 30, 70, 20, 40, 60, 80];
const BST_SWAPPED: Slot[] = [50, 70, 30];
/** Every parent and child pair is in order, but 55 is on the left of 50 and larger than it. */
const BST_TRAP: Slot[] = [50, 30, 70, 20, 55, 60, 80];
const LCA_TREE: Slot[] = [6, 2, 9, 7, 4, null, 1, null, null, 3, 8];
const PATH_TREE: Slot[] = [-10, 3, 7, -4, null, 5, 6];

/** Rows of values the way Python prints a list of lists: [[12], [5, 18]]. */
const pyRows = (rows: number[][]) => `[${rows.map((row) => `[${row.join(", ")}]`).join(", ")}]`;

/** The limits a node must fall strictly between, in words. */
function rangeText(low: number | null, high: number | null): string {
  if (low === null && high === null) return "any value";
  if (low === null) return `less than ${high}`;
  if (high === null) return `more than ${low}`;
  return `more than ${low} and less than ${high}`;
}

interface RangeCheck {
  node: TNode;
  low: number | null;
  high: number | null;
  ok: boolean;
}

/** Walks a tree top-down, handing each node the range its ancestors allow. Stops at the first node outside its range. */
function rangeWalk(root: TNode | null): RangeCheck[] {
  const steps: RangeCheck[] = [];
  let failed = false;
  const visit = (node: TNode | null, low: number | null, high: number | null) => {
    if (!node || failed) return;
    const ok = (low === null || node.value > low) && (high === null || node.value < high);
    steps.push({ node, low, high, ok });
    if (!ok) {
      failed = true;
      return;
    }
    visit(node.left, low, node.value);
    visit(node.right, node.value, high);
  };
  visit(root, null, null);
  return steps;
}

/** The nodes on the path between two nodes: up from a to where the two meet, then down to b. */
function pathBetween(a: TNode, b: TNode): TNode[] {
  const upA = upFrom(a);
  const upB = upFrom(b);
  const top = upA.find((n) => upB.includes(n))!;
  return [...upA.slice(0, upA.indexOf(top) + 1), ...upB.slice(0, upB.indexOf(top)).reverse()];
}

const sumOf = (nodes: TNode[]) => nodes.reduce((total, n) => total + n.value, 0);

export const trees: Level[] = [
  {
    id: "tree-max-depth",
    tier: 2,
    table: "trees",
    title: "Tree Depth",
    blurb: "Count the nodes on the longest path from the top of a tree to the bottom.",
    fn: "max_depth",
    io: { args: ["tree"] },
    starter: `${NODE_COMMENT}
def max_depth(root):
    # Return the number of nodes on the longest path from root down to a leaf.
    pass
`,
    statement: `You get the root of a binary tree. Return its **depth**: the number of nodes on the longest path that starts at the root and goes down to a leaf. A leaf is a node with no children.

- The depth counts nodes, not the links between them.
- A tree with only a root has depth 1.
- An empty tree has depth 0.

${TREE_FORMAT} ${RECEIVES}

Trees in the tests go up to 20,000 nodes.`,
    examples: [
      { call: `max_depth(${py(DEPTH_TREE)})`, result: "4", why: "The longest path is 5, 2, 3, 1. The path 5, 8, 9 has only 3 nodes." },
      { call: "max_depth([10, 20, None, 30])", result: "3", why: "Each node below the root is a left child, so the only path is 10, 20, 30." },
      { call: "max_depth([])", result: "0", why: "An empty tree has no nodes." },
    ],
    constraints: ["0 <= number of nodes <= 20,000", "The tree is at most 500 levels deep.", "-100,000 <= node value <= 100,000"],
    tests: [
      { args: [DEPTH_TREE], expected: 4, label: "the deepest leaf is on the inside" },
      { args: [[10, 20, null, 30]], expected: 3, label: "every node on the left" },
      { args: [[6]], expected: 1, label: "a single node" },
      { args: [[]], expected: 0, label: "an empty tree", hidden: true },
      { args: [[1, null, 2, null, 3, null, 4, null, 5]], expected: 5, label: "every node on the right", hidden: true },
      { args: [[4, -3, 9, 0, 0, null, null, -8]], expected: 4, label: "negative and repeated values", hidden: true },
      {
        argsPy: "([1] + [x for i in range(2, 451) for x in (i, None)],)",
        expected: 450,
        label: "one path 450 nodes long",
        hidden: true,
      },
      {
        argsPy: "([1] + [x for i in range(2, 301) for x in (-i, i, None, None)],)",
        expected: 300,
        label: "a long spine with a leaf on every node",
        hidden: true,
      },
      { argsPy: "(list(range(1, 20001)),)", expected: 15, label: "20,000 nodes, every row filled", hidden: true },
    ],
    parSeconds: 300,
    pattern: "tree",
    prep: ["classes", "trees", "recursion"],
    hints: {
      nudge: "The tree under the root is made of two smaller trees, one on each side. If someone told you how deep each of those was, how would you finish the job?",
      blueprint: [
        "If the node you are given is None, the tree is empty, so return 0.",
        "Otherwise find the depth of the tree under the left child by calling max_depth on it, and do the same for the right child.",
        "Keep each of those two answers in a variable. Calling the same side twice to compare them doubles the work at every level.",
        "The current node sits on top of the deeper side, so return 1 plus the larger of the two.",
      ],
    },
    debrief: {
      summary:
        "A tree's depth depends only on the depths of its two sides, so the function asks each side once and adds one for the node on top. Every node is visited exactly once. The extra space is the chain of calls still waiting to finish, which is as long as the tree is deep.",
      time: "O(n)",
      space: "O(h), where h is the height of the tree",
      interviewTip:
        "Say how you count before you code: nodes, not links, and 0 for an empty tree. Then mention that the recursion goes as deep as the tree, so a very lopsided tree with a million nodes would need a loop that walks the tree one row at a time instead.",
    },
    demo: () => {
      const film = new Film();
      const root = readTree(DEPTH_TREE)!;
      const all = preorder(root);
      const listLabel = "how the game writes it";
      film.add(
        `This is a binary tree. Every node has at most two children, a left one and a right one. The node at the top, ${root.value}, is the root.`,
        tree(DEPTH_TREE, { tones: { [root.index]: "lit" } }),
        cells(shown(DEPTH_TREE), { label: listLabel, index: true }),
      );
      const gap = DEPTH_TREE.indexOf(null);
      const owner = all.find((n) => n.leftSlot === gap || n.rightSlot === gap)!;
      film.add(
        `The list reads the tree row by row, left to right. None marks a missing child: ${owner.value} has no ${owner.leftSlot === gap ? "left" : "right"} child, so that slot holds None.`,
        tree(DEPTH_TREE, { tones: { [owner.index]: "lit" } }),
        cells(shown(DEPTH_TREE), { label: listLabel, index: true, tones: { [gap]: "lit" } }),
      );
      const leaves = all.filter(isLeaf);
      film.add(
        `A leaf is a node with no children. This tree has ${leaves.length} leaves: ${andList(leaves.map((n) => n.value))}. Every path down from the root ends at one of them.`,
        tree(DEPTH_TREE, { tones: toneNodes(leaves, "lit") }),
      );
      const paths = leaves.map((leaf) => upFrom(leaf).reverse()).sort((a, b) => a.length - b.length);
      const longest = paths[paths.length - 1];
      for (const path of paths.slice(0, -1)) {
        film.add(
          `From the root down to the leaf ${path[path.length - 1].value} the path is ${seq(path)}. That is ${path.length} nodes.`,
          tree(DEPTH_TREE, { tones: toneNodes(path, "lit") }),
          text("nodes on this path", path.length),
        );
      }
      film.add(
        `Down to the leaf ${longest[longest.length - 1].value} the path is ${seq(longest)}: ${longest.length} nodes. No path is longer, so the depth is ${longest.length}.`,
        tree(DEPTH_TREE, { tones: toneNodes(longest, "good") }),
        text("nodes on this path", longest.length, "good"),
        text("answer", longest.length, "good"),
      );
      film.add(
        "A tree with only a root has depth 1. The root is also its only leaf.",
        tree([6], { tones: { 0: "good" } }),
        text("answer", 1, "good"),
      );
      film.add(
        "An empty tree has no nodes at all. Your function receives None, and the depth is 0.",
        text("tree", "None, written as []"),
        text("answer", 0, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const root = readTree(DEPTH_TREE)!;
      const depthOf = new Map<TNode, number>();
      const known: [number, number][] = [];
      const mapLabel = "depth of the tree under each node";
      film.add(
        "Work from the bottom up. The depth of a tree is one more than the depth of its deeper side, so give every node the depth of the tree hanging from it, children before parents.",
        tree(DEPTH_TREE),
        dict([], { label: mapLabel }),
      );
      for (const node of postorder(root)) {
        const l = node.left ? depthOf.get(node.left)! : 0;
        const r = node.right ? depthOf.get(node.right)! : 0;
        const d = 1 + Math.max(l, r);
        const kids = childrenOf(node);
        let note: string;
        if (kids.length === 0) {
          note = `${node.value} is a leaf. Both of its sides are empty and count as 0, so the tree under ${node.value} is 1 deep.`;
        } else if (kids.length === 1) {
          note = `${node.value} has one side ${Math.max(l, r)} deep, and its empty side counts as 0. Add 1 for ${node.value} itself: the tree under it is ${d} deep.`;
        } else {
          note = `${node.value} has a left side ${l} deep and a right side ${r} deep. Take the deeper one and add 1 for ${node.value} itself: ${d}.`;
        }
        depthOf.set(node, d);
        known.push([node.value, d]);
        const finished = [...depthOf.keys()].filter((n) => n !== node && !kids.includes(n));
        film.add(
          note,
          tree(DEPTH_TREE, {
            pointers: { here: node.index },
            tones: { ...toneNodes(finished, "dim"), ...toneNodes(kids, "cool"), [node.index]: "lit" },
          }),
          dict(known, { label: mapLabel, tones: { [String(node.value)]: "lit" } }),
        );
      }
      // Follow the deeper side down from the root to show the path the answer counts.
      const deepest: TNode[] = [];
      for (let n: TNode | null = root; n; ) {
        deepest.push(n);
        const l: number = n.left ? depthOf.get(n.left)! : 0;
        const r: number = n.right ? depthOf.get(n.right)! : 0;
        n = l === 0 && r === 0 ? null : l >= r ? n.left : n.right;
      }
      film.add(
        `The root's number is the answer: ${depthOf.get(root)}, from the path ${seq(deepest)}. Each node was visited once and asked each of its sides one time.`,
        tree(DEPTH_TREE, { tones: toneNodes(deepest, "good") }),
        dict(known, { label: mapLabel, tones: { [String(root.value)]: "good" } }),
        text("answer", depthOf.get(root)!, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "invert-tree",
    tier: 2,
    table: "trees",
    title: "Mirror the Tree",
    blurb: "Turn a tree into its mirror image, left for right at every node.",
    fn: "invert_tree",
    io: { args: ["tree"], result: "tree" },
    starter: `${NODE_COMMENT}
def invert_tree(root):
    # Return the root of the tree after it has been turned into its mirror image.
    pass
`,
    statement: `You get the root of a binary tree. Turn the tree into its **mirror image** and return its root.

In the mirror image, every node's left child and right child trade places, at every level of the tree. The root stays on top, the leftmost node ends up rightmost, and a node that had only a left child ends up with only a right child.

- You may change the tree you are given or build a new one. Only the tree you return is checked.
- An empty tree stays empty: return \`None\`.

${TREE_FORMAT} ${RECEIVES} The tree you return is shown the same way, with any \`None\`s at the very end left off.

Trees in the tests go up to 20,000 nodes.`,
    examples: [
      {
        call: `invert_tree(${py(MIRROR_TREE)})`,
        result: "[5, 2, 9, 7, 4, None, 6]",
        why: "9 and 2 trade sides, and so do the children under each of them.",
      },
      { call: "invert_tree([1, 2])", result: "[1, None, 2]", why: "The only child moves from the left to the right." },
      { call: "invert_tree([])", result: "[]", why: "An empty tree stays empty." },
    ],
    constraints: ["0 <= number of nodes <= 20,000", "The tree is at most 500 levels deep.", "-100,000 <= node value <= 100,000"],
    tests: [
      { args: [MIRROR_TREE], expected: [5, 2, 9, 7, 4, null, 6], label: "seven nodes with one gap" },
      { args: [[1, 2]], expected: [1, null, 2], label: "one child changes sides" },
      { args: [[3]], expected: [3], label: "a single node" },
      { args: [[]], expected: [], label: "an empty tree", hidden: true },
      {
        args: [[10, 20, 30, 40, 50, 60, 70, 80]],
        expected: [10, 30, 20, 70, 60, 50, 40, null, null, null, null, null, null, null, 80],
        label: "a bottom row that is only partly filled",
        hidden: true,
      },
      { args: [[1, 1, 2, null, 1, 2]], expected: [1, 2, 1, null, 2, 1], label: "repeated values", hidden: true },
      {
        argsPy: "([1] + [x for i in range(2, 451) for x in (i, None)],)",
        expectedPy: "[1] + [x for i in range(2, 451) for x in (None, i)]",
        label: "a 450-node path that leans left",
        hidden: true,
      },
      {
        argsPy: "([1] + [x for i in range(2, 401) for x in ((i, None) if i % 2 == 0 else (None, i))],)",
        expectedPy: "[1] + [x for i in range(2, 401) for x in ((None, i) if i % 2 == 0 else (i, None))]",
        label: "a zigzag path 400 nodes long",
        hidden: true,
      },
      {
        argsPy: "(list(range(1, 20001)),)",
        expectedPy:
          "[v for d in range(15) for v in [None] * (2 ** d - len(range(2 ** d, min(2 ** (d + 1), 20001)))) + list(range(min(2 ** (d + 1), 20001) - 1, 2 ** d - 1, -1))]",
        label: "20,000 nodes",
        hidden: true,
      },
    ],
    parSeconds: 300,
    pattern: "tree",
    prep: ["classes", "trees", "recursion"],
    hints: {
      nudge: "A mirrored tree looks like a big change, but it is made of one small change repeated. What happens to a single node and its two children in the mirror?",
      blueprint: [
        "If the node is None, there is nothing to mirror: return None.",
        "Trade the node's left and right children in one step. Python's a, b = b, a form does this without losing either one.",
        "Call invert_tree on the node's new left child and on its new right child, so the trees under them are mirrored too.",
        "Return the node. The whole tree is mirrored once every node has traded its children.",
      ],
    },
    debrief: {
      summary:
        "The mirror of a tree is the same small move made at every node: its two children trade places, and everything below each child moves with it. Each node is touched exactly once, so the work grows with the size of the tree. The extra space is the chain of calls, as long as the tree is deep.",
      time: "O(n)",
      space: "O(h), where h is the height of the tree",
      interviewTip:
        "Watch for the classic slip: setting the left child first and then reading it to build the right child, which uses the new left instead of the old one. Trading both at once avoids it. Mention that a stack or queue of nodes to visit does the same job without deep recursion.",
    },
    demo: () => {
      const film = new Film();
      const before = readTree(MIRROR_TREE)!;
      // Build the mirror as a separate tree whose nodes remember where they came from.
      const copy = (n: TNode | null): TNode | null => (n ? { ...n, left: copy(n.right), right: copy(n.left) } : null);
      const after = writeTree(copy(before));
      const moved = new Map<number, number>();
      for (const [node, at] of after.at) moved.set(node.index, at);
      const both = (indices: number[], t: Tone) => [
        tree(MIRROR_TREE, { label: "the tree you get", tones: tone(indices, t) }),
        tree(after.values, { label: "its mirror image", tones: tone(indices.map((i) => moved.get(i)!), t) }),
      ];
      film.add(
        "Here is a tree. Picture a mirror standing beside it. The task is to turn the tree into its reflection and return the root.",
        tree(MIRROR_TREE, { label: "the tree you get" }),
        cells(shown(MIRROR_TREE), { label: "how the game writes it", index: true }),
      );
      const leftKid = before.left!;
      film.add(
        `In the reflection the root stays on top, but its two sides trade places. ${leftKid.value} was the root's left child. In the mirror it is the right child.`,
        ...both([leftKid.index], "lit"),
      );
      const bottom = rowsOf(before);
      const lastRow = bottom[bottom.length - 1];
      film.add(
        `It happens at every level, not only at the top. ${lastRow[0].value} was the leftmost node on the bottom row. In the mirror it is the rightmost.`,
        ...both([lastRow[0].index], "lit"),
      );
      const lone = preorder(before).find((n) => childrenOf(n).length === 1)!;
      const loneKid = childrenOf(lone)[0];
      const fromSide = lone.left ? "left" : "right";
      film.add(
        `Gaps move too. ${lone.value} had only a ${fromSide} child, ${loneKid.value}. In the mirror, ${lone.value} has only a ${fromSide === "left" ? "right" : "left"} child.`,
        ...both([lone.index, loneKid.index], "lit"),
      );
      film.add(
        "Return the root of the mirrored tree. The game writes the result row by row, the same way as the input.",
        tree(after.values, { label: "returned tree", tones: tone([...moved.values()], "good") }),
        cells(shown(after.values), { label: "how the game writes it", index: true }),
      );
      film.add(
        "A single node is its own mirror. An empty tree stays empty: return None, which the game shows as [].",
        tree([3], { tones: { 0: "good" } }),
        text("empty tree", "None, shown as []"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const root = readTree(MIRROR_TREE)!;
      const done: TNode[] = [];
      const draw = (label: string, current: TNode, kids: TNode[]) => {
        const out = writeTree(root);
        const where = (nodes: TNode[], t: Tone) => tone(nodes.map((n) => out.at.get(n)!), t);
        return tree(out.values, {
          label,
          pointers: { here: out.at.get(current)! },
          tones: { ...where(done, "dim"), ...where(kids, "cool"), [out.at.get(current)!]: "lit" },
        });
      };
      film.add(
        "One small move, made at every node, builds the whole mirror: trade the node's left and right children. Everything hanging below each child moves along with it.",
        tree(MIRROR_TREE, { tones: { [root.index]: "lit" } }),
      );
      const visit = (node: TNode | null) => {
        if (!node) return;
        const kids = childrenOf(node);
        if (kids.length === 0) {
          film.add(`${node.value} has no children, so there is nothing to trade.`, draw("the tree so far", node, []));
        } else {
          const beforeSwap = draw("before this step", node, kids);
          const oldLeft = node.left;
          const oldRight = node.right;
          node.left = oldRight;
          node.right = oldLeft;
          film.add(
            kids.length === 2
              ? `At ${node.value}: its left child ${oldLeft!.value} and right child ${oldRight!.value} trade places. The branches under them come along.`
              : `At ${node.value}: its only child, ${kids[0].value}, moves from the ${oldLeft ? "left" : "right"} to the ${oldLeft ? "right" : "left"}.`,
            beforeSwap,
            draw("after this step", node, kids),
          );
        }
        done.push(node);
        visit(node.left);
        visit(node.right);
      };
      visit(root);
      const final = writeTree(root);
      film.add(
        "Every node has traded its children once, so the whole tree is now its mirror. Return the root.",
        tree(final.values, { tones: tone([...final.at.values()], "good") }),
        text("returned", py(final.values), "good"),
      );
      return film.frames;
    },
  },

  {
    id: "level-order",
    tier: 3,
    table: "trees",
    title: "Row by Row",
    blurb: "List a tree's values one row at a time, starting from the top.",
    fn: "level_order",
    io: { args: ["tree"] },
    starter: `${NODE_COMMENT}
def level_order(root):
    # Return a list with one list of values per row: top row first, each row left to right.
    pass
`,
    statement: `You get the root of a binary tree. Return its values **row by row**: a list that holds one inner list for each row of the tree.

- The first inner list holds only the root's value. The next holds the values one row down, and so on to the bottom row.
- Inside each row, values go from left to right.
- Missing children leave no gap. A row holds only the values that are there.
- An empty tree gives an empty list, \`[]\`.

${TREE_FORMAT} ${RECEIVES}

Trees in the tests go past 130,000 nodes, and some are hundreds of rows deep.`,
    examples: [
      {
        call: `level_order(${py(ROWS_TREE)})`,
        result: "[[12], [5, 18], [3, 14, 21], [4]]",
        why: "4 is the right child of 3, so it sits alone on the fourth row.",
      },
      { call: "level_order([2, 4, None, 6, 8])", result: "[[2], [4], [6, 8]]", why: "2 has only a left child, 4, and 6 and 8 hang below 4." },
      { call: "level_order([])", result: "[]" },
    ],
    constraints: ["0 <= number of nodes <= 140,000", "The tree is at most 500 levels deep.", "-1,000,000 <= node value <= 1,000,000"],
    tests: [
      { args: [ROWS_TREE], expected: [[12], [5, 18], [3, 14, 21], [4]], label: "four rows with gaps" },
      { args: [[2, 4, null, 6, 8]], expected: [[2], [4], [6, 8]], label: "one side missing near the top" },
      { args: [[7]], expected: [[7]], label: "a single node" },
      { args: [[]], expected: [], label: "an empty tree", hidden: true },
      { args: [[0, -1, -1, -2, null, null, -2]], expected: [[0], [-1, -1], [-2, -2]], label: "negative and repeated values", hidden: true },
      {
        args: [[1, 2, 3, null, 4, 5, null, 6, null, null, 7]],
        expected: [[1], [2, 3], [4, 5], [6, 7]],
        label: "rows with holes in the middle",
        hidden: true,
      },
      {
        argsPy: "([1] + [x for i in range(2, 451) for x in (None, i)],)",
        expectedPy: "[[i] for i in range(1, 451)]",
        label: "450 rows of one node each",
        hidden: true,
      },
      {
        argsPy: "(list(range(1, 20001)),)",
        expectedPy: "[list(range(2 ** d, min(2 ** (d + 1), 20001))) for d in range(15)]",
        label: "20,000 nodes, every row filled",
        hidden: true,
      },
      {
        // A full tree of 131,071 nodes (17 rows), then a 400-node tail hanging from its last node.
        argsPy:
          "(lambda n, t: (list(range(1, n + 1)) + [None] * (n - 1) + [x for i in range(n + 1, n + t + 1) for x in (i, None)],))(131071, 400)",
        expectedPy: "[list(range(2 ** d, 2 ** (d + 1))) for d in range(17)] + [[i] for i in range(131072, 131472)]",
        label: "131,071 nodes with a 400-node tail",
        hidden: true,
      },
    ],
    parSeconds: 540,
    pattern: "tree",
    prep: ["classes", "trees", "queues", "big-o"],
    hints: {
      nudge: "Every node of one row has to come out before any node of the next row, left to right. Think about a container that hands things back in the same order you put them in.",
      blueprint: [
        "If the root is None, return an empty list.",
        "Keep a waiting line of nodes, a deque from collections, holding only the root to start.",
        "While the line is not empty, count how many nodes are in it. Exactly that many make up the current row.",
        "Take that many nodes from the front, one at a time. Add each value to a new row list, and add the node's left child, then its right child, to the back of the line when they exist.",
        "When the row is finished, add it to the result and go around again.",
      ],
    },
    debrief: {
      summary:
        "A first in, first out line hands nodes back in the order they joined, and a node's children always join after every node of its own row. So the line always holds the rest of the current row followed by the start of the next one, and its length at the start of a row says exactly where that row ends. Each node joins and leaves the line once.",
      time: "O(n)",
      space: "O(w), where w is the widest row, up to about n / 2",
      interviewTip:
        "Use collections.deque and say why: removing from the front of a plain list shifts every item after it. Name the walk as breadth-first search, and mention that the same row-at-a-time loop answers related questions, such as the rightmost value on each row or the depth of the shallowest leaf.",
    },
    demo: () => {
      const film = new Film();
      const root = readTree(ROWS_TREE)!;
      const rows = rowsOf(root);
      film.add(
        "A tree, and the list the game uses to write it down, with None for a missing child. The task is to read the values back out one row at a time.",
        tree(ROWS_TREE),
        cells(shown(ROWS_TREE), { label: "how the game writes it", index: true }),
      );
      const answer: number[][] = [];
      rows.forEach((row, k) => {
        answer.push(row.map((n) => n.value));
        const parents = new Set(row.map((n) => n.parent));
        let note: string;
        if (k === 0) {
          note = `Row 1 is the root alone: ${row[0].value}. It becomes the first inner list.`;
        } else if (row.length === 1) {
          const only = row[0];
          note = `Row ${k + 1} holds only ${only.value}, the ${only.parent!.left === only ? "left" : "right"} child of ${only.parent!.value}. The missing children around it add nothing to the row.`;
        } else if (parents.size > 1) {
          note = `Row ${k + 1} holds ${andList(row.map((n) => n.value))}, read left to right. They hang from different parents, but they sit on the same row, so they go in the same list.`;
        } else {
          note = `Row ${k + 1} holds ${andList(row.map((n) => n.value))}, read left to right.`;
        }
        film.add(
          note,
          tree(ROWS_TREE, { tones: { ...toneNodes(rows.slice(0, k).flat(), "dim"), ...toneNodes(row, "lit") } }),
          text("rows so far", pyRows(answer)),
        );
      });
      film.add(
        `That is every row. Return the list of rows, top row first: ${pyRows(answer)}.`,
        tree(ROWS_TREE, { tones: toneNodes(rows.flat(), "good") }),
        text("answer", pyRows(answer), "good"),
      );
      film.add(
        "An empty tree has no rows, so the answer is an empty list.",
        text("tree", "None, written as []"),
        text("answer", "[]", "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const root = readTree(ROWS_TREE)!;
      const lineLabel = "waiting line (front on the left)";
      const line: TNode[] = [root];
      const rows: number[][] = [];
      const done: TNode[] = [];
      const picture = (current: TNode | null) =>
        tree(ROWS_TREE, {
          tones: { ...toneNodes(done, "dim"), ...toneNodes(line, "cool"), ...(current ? { [current.index]: "lit" as const } : {}) },
        });
      const waiting = () => cells(line.map((n) => n.value), { label: lineLabel, tones: tone(line.map((_, i) => i), "cool") });
      film.add(
        "Keep a waiting line of nodes. Nodes join at the back and leave from the front, so they leave in the order they joined. At the start the line holds only the root.",
        picture(null),
        waiting(),
        text("rows so far", "[]"),
      );
      while (line.length > 0) {
        const size = line.length;
        const rowNumber = rows.length + 1;
        film.add(
          size === 1
            ? `The line holds 1 node: ${line[0].value}. That is all of row ${rowNumber}, so take out 1 node and no more.`
            : `The line holds ${size} nodes: ${andList(line.map((n) => n.value))}. Those are all of row ${rowNumber}, so take out exactly ${size} and no more.`,
          picture(null),
          waiting(),
          text("rows so far", pyRows(rows)),
        );
        const row: number[] = [];
        for (let k = 0; k < size; k++) {
          const node = line.shift()!;
          row.push(node.value);
          const kids = childrenOf(node);
          line.push(...kids);
          const joined =
            kids.length === 0
              ? "It has no children, so nothing joins the line."
              : kids.length === 1
                ? `Its child ${kids[0].value} joins the back of the line.`
                : `Its children ${kids[0].value} and ${kids[1].value} join the back of the line, left first.`;
          film.add(
            `Take ${node.value} from the front and add it to row ${rowNumber}. ${joined}`,
            picture(node),
            waiting(),
            text(`row ${rowNumber}`, `[${row.join(", ")}]`, "lit"),
          );
          done.push(node);
        }
        rows.push(row);
      }
      film.add(
        "The line is empty, so every row is done. Each node joined the line once and left it once.",
        tree(ROWS_TREE, { tones: toneNodes(done, "good") }),
        cells([], { label: lineLabel }),
        text("answer", pyRows(rows), "good"),
      );
      return film.frames;
    },
  },

  {
    id: "validate-bst",
    tier: 3,
    table: "trees",
    title: "Valid Search Tree",
    blurb: "Decide whether every value in a tree sits on the correct side.",
    fn: "is_valid_bst",
    io: { args: ["tree"] },
    starter: `${NODE_COMMENT}
def is_valid_bst(root):
    # Return True if the tree is a valid binary search tree, otherwise False.
    pass
`,
    statement: `You get the root of a binary tree. Return \`True\` if it is a valid **binary search tree**, and \`False\` if it is not.

A binary search tree keeps its values in order. It is valid when every node follows both of these rules:

- Every value in the node's left subtree, meaning its left child and everything below that child, is **smaller** than the node's value.
- Every value in its right subtree is **larger** than the node's value.

The rules cover the whole subtree, not only the children: a node far down must respect every node above it. Equal values break the rules, so a valid tree never holds the same value twice. An empty tree is valid.

${TREE_FORMAT} ${RECEIVES}

Trees in the tests go up to about 17,000 nodes, and some are hundreds of rows deep.`,
    examples: [
      { call: `is_valid_bst(${py(BST_GOOD)})`, result: "True" },
      { call: `is_valid_bst(${py(BST_SWAPPED)})`, result: "False", why: "70 is on the left side of 50 but is larger than 50." },
      {
        call: `is_valid_bst(${py(BST_TRAP)})`,
        result: "False",
        why: "55 is larger than its parent 30, which is fine, but it is on the left side of 50 and larger than 50.",
      },
    ],
    constraints: [
      "0 <= number of nodes <= 20,000",
      "The tree is at most 500 levels deep.",
      "-2,147,483,648 <= node value <= 2,147,483,647",
      "Return a real boolean, True or False.",
    ],
    tests: [
      { args: [BST_GOOD], expected: true, label: "seven nodes in order" },
      { args: [BST_SWAPPED], expected: false, label: "children on the wrong sides" },
      { args: [BST_TRAP], expected: false, label: "a grandchild on the wrong side of the root" },
      { args: [[]], expected: true, label: "an empty tree", hidden: true },
      { args: [[-7]], expected: true, label: "a single negative node", hidden: true },
      { args: [[40, null, 40]], expected: false, label: "a repeated value", hidden: true },
      {
        // Every parent and child pair is in order, but 95 sits on the right side of 100.
        args: [[100, 50, 150, null, null, 120, 200, 110, null, null, null, 95]],
        expected: false,
        label: "a deep node breaks a rule set far above it",
        hidden: true,
      },
      { args: [[-2147483648, null, 2147483647]], expected: true, label: "the smallest and largest allowed values", hidden: true },
      {
        // A perfect search tree of even values. The leftmost leaf of the right side gets an odd
        // value below the root: still smaller than its own parent, but on the root's right side.
        argsPy:
          "(lambda v: (v[:12287] + [16383] + v[12288:],))([(2 * j + 1) * 2 ** (14 - d) for d in range(14) for j in range(2 ** d)])",
        expected: false,
        label: "16,383 nodes, one deep node out of place",
        hidden: true,
      },
      {
        // A 450-node path leaning right, with a perfect search tree of 16,383 larger values hanging below it.
        argsPy:
          "([1] + [x for i in range(2, 451) for x in (None, i)] + [None] + [450 + (2 * j + 1) * 2 ** (13 - d) for d in range(14) for j in range(2 ** d)],)",
        expected: true,
        label: "a long path above a big bushy tree",
        hidden: true,
      },
    ],
    parSeconds: 600,
    pattern: "tree",
    prep: ["classes", "trees", "binary-search-trees", "recursion"],
    hints: {
      nudge: "Comparing a node with its own children is not enough, because a node far down must also respect every ancestor above it. What could each node be handed from above so that checking it takes one comparison?",
      blueprint: [
        "Write a helper that takes a node plus the lowest and highest values it is allowed to have. Call it on the root with no limits: float('-inf') and float('inf').",
        "If the node is None, return True. An empty spot breaks no rule.",
        "If the node's value is not strictly between the two limits, return False.",
        "Check the left child with the same low limit and the node's value as the new high limit. Check the right child with the node's value as the new low limit and the same high limit.",
        "Return True only if both sides pass.",
      ],
    },
    debrief: {
      summary:
        "Each step down adds a limit: going left caps everything below at the current value, and going right puts a floor under it. Carrying the tightest floor and cap down the tree turns a rule about whole subtrees into one comparison per node, so every node is checked once. Reading the values in order, left side then node then right side, and checking that they strictly increase works for the same reason.",
      time: "O(n)",
      space: "O(h), where h is the height of the tree",
      interviewTip:
        "Draw the trap before you code: a node that is in order with its parent but on the wrong side of a grandparent. It shows the interviewer why a parent and child check fails. Start the limits at infinity rather than a made-up big number, so the smallest and largest allowed values still pass.",
    },
    demo: () => {
      const film = new Film();
      const good = readTree(BST_GOOD)!;
      const leftSide = preorder(good.left);
      const rightSide = preorder(good.right);
      film.add(
        "A binary search tree keeps its values in order. At every node, everything on the left side is smaller than the node and everything on the right side is larger.",
        tree(BST_GOOD),
      );
      film.add(
        `Check the root, ${good.value}. Its left side holds ${andList(leftSide.map((n) => n.value))}, all smaller. Its right side holds ${andList(rightSide.map((n) => n.value))}, all larger. ${good.value} passes.`,
        tree(BST_GOOD, { tones: { ...toneNodes(leftSide, "cool"), ...toneNodes(rightSide, "cool"), [good.index]: "lit" } }),
      );
      // Check every node the plain way: compare it with everything on each side.
      const passes = (node: TNode) =>
        preorder(node.left).every((n) => n.value < node.value) && preorder(node.right).every((n) => n.value > node.value);
      const everyone = preorder(good);
      const inner = everyone.filter((n) => n !== good && !isLeaf(n));
      const verdict = everyone.every(passes) ? "True" : "False";
      film.add(
        `${andList(inner.map((n) => n.value))} pass the same check, and the leaves have nothing below them. Every node passes, so the answer is ${verdict}.`,
        tree(BST_GOOD, { tones: toneNodes(everyone, "good") }),
        text("answer", verdict, "good"),
      );
      const swapped = readTree(BST_SWAPPED)!;
      film.add(
        `Here ${swapped.left!.value} is on the left side of ${swapped.value} but is larger, and ${swapped.right!.value} is on the right side but is smaller. The answer is False.`,
        tree(BST_SWAPPED, { tones: { [swapped.index]: "lit", [swapped.left!.index]: "hot", [swapped.right!.index]: "hot" } }),
        text("answer", "False", "hot"),
      );
      const trap = readTree(BST_TRAP)!;
      const inLeftOf = (above: TNode, node: TNode) => preorder(above.left).includes(node);
      const breaks = (above: TNode, node: TNode) => (inLeftOf(above, node) ? node.value >= above.value : node.value <= above.value);
      // A node that is in order with its parent but on the wrong side of an older ancestor.
      const culprit = preorder(trap).find((n) => n.parent && !breaks(n.parent, n) && upFrom(n).slice(2).some((a) => breaks(a, n)))!;
      const elder = upFrom(culprit).slice(2).find((a) => breaks(a, culprit))!;
      const parent = culprit.parent!;
      const childSide = parent.left === culprit ? "left" : "right";
      film.add(
        `This tree is trickier. ${culprit.value} is the ${childSide} child of ${parent.value} and is ${childSide === "right" ? "larger" : "smaller"} than ${parent.value}, so that parent and child look fine.`,
        tree(BST_TRAP, { tones: { [parent.index]: "lit", [culprit.index]: "lit" } }),
      );
      const elderSide = inLeftOf(elder, culprit) ? "left" : "right";
      film.add(
        `But ${culprit.value} is also on the ${elderSide} side of ${elder.value}, and it is ${elderSide === "left" ? "larger" : "smaller"} than ${elder.value}. The rule covers everything below a node, not only its children. False.`,
        tree(BST_TRAP, {
          tones: { ...toneNodes(preorder(elderSide === "left" ? elder.left : elder.right), "cool"), [elder.index]: "lit", [culprit.index]: "hot" },
        }),
        text("answer", "False", "hot"),
      );
      film.add(
        "Equal values break the rule too: this second 40 is on the right side of the first but is not larger. An empty tree has nothing that could break the rule, so it is valid.",
        tree([40, null, 40], { tones: { 0: "lit", 2: "hot" } }),
        text("answer", "False", "hot"),
        text("empty tree", "True"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const show = (values: Slot[], steps: RangeCheck[], k: number) => {
        const step = steps[k];
        const passed = steps.slice(0, k).map((s) => s.node);
        return tree(values, {
          pointers: { here: step.node.index },
          tones: { ...toneNodes(passed, "good"), [step.node.index]: step.ok ? "lit" : "hot" },
        });
      };
      const say = (step: RangeCheck) => {
        const v = step.node.value;
        const range = rangeText(step.low, step.high);
        if (!step.ok) {
          const cap = step.high !== null && v >= step.high;
          const limit = cap ? step.high! : step.low!;
          const source = upFrom(step.node).find((a) => a !== step.node && a.value === limit)!;
          const levels = step.node.depth - source.depth;
          const from = levels === 1 ? "its parent" : `${source.parent ? source.value : "the root"}, ${levels} levels up`;
          return `${v} must be ${range}, and it is not. The ${cap ? "cap" : "floor"} of ${limit} came from ${from}. The answer is False.`;
        }
        const below = `Below it, the left side must also be less than ${v}, and the right side more than ${v}.`;
        if (step.low === null && step.high === null) {
          return `${v} is the root, so any value is allowed. Below it, the left side must be less than ${v}, and the right side more than ${v}.`;
        }
        if (isLeaf(step.node)) return `${v} must be ${range}. It is, and it has no children.`;
        return `${v} must be ${range}. It is. ${below}`;
      };
      const good = readTree(BST_GOOD)!;
      film.add(
        "Give each node a range it must fall inside. The root may be anything. Each step down narrows the range: going left caps it at the node you left, and going right puts a floor under it.",
        tree(BST_GOOD, { tones: { [good.index]: "lit" } }),
        text("allowed range", "any value", "lit"),
      );
      const goodSteps = rangeWalk(good);
      goodSteps.forEach((step, k) => {
        film.add(say(step), show(BST_GOOD, goodSteps, k), text("allowed range", rangeText(step.low, step.high), "lit"));
      });
      film.add(
        "Every node fell inside its range, so this tree is valid: True. Each node was checked once, against two limits.",
        tree(BST_GOOD, { tones: toneNodes(preorder(good), "good") }),
        text("answer", "True", "good"),
      );
      const trapSteps = rangeWalk(readTree(BST_TRAP));
      const caught = trapSteps[trapSteps.length - 1].node;
      film.add(
        `Now the tree where ${caught.value} sits under ${caught.parent!.value}. Checking ${caught.value} against its parent alone would let it pass. Its range will not.`,
        tree(BST_TRAP, { tones: { [caught.index]: "cool" } }),
        text("allowed range", "any value"),
      );
      trapSteps.forEach((step, k) => {
        film.add(
          say(step),
          show(BST_TRAP, trapSteps, k),
          text("allowed range", rangeText(step.low, step.high), step.ok ? "lit" : "hot"),
          ...(step.ok ? [] : [text("answer", "False", "hot")]),
        );
      });
      const twins: Slot[] = [40, null, 40];
      const twinSteps = rangeWalk(readTree(twins));
      const twin = twinSteps[twinSteps.length - 1];
      film.add(
        `The checks are strict. The second 40 must be ${rangeText(twin.low, twin.high)}, and 40 is not, so a repeated value is caught the same way.`,
        show(twins, twinSteps, twinSteps.length - 1),
        text("allowed range", rangeText(twin.low, twin.high), "hot"),
        text("answer", "False", "hot"),
      );
      return film.frames;
    },
  },

  {
    id: "lowest-common-ancestor",
    tier: 4,
    table: "trees",
    title: "Shared Ancestor",
    blurb: "Find the deepest node that has two given values somewhere below it.",
    fn: "lowest_common_ancestor",
    io: { args: ["tree", "plain", "plain"] },
    starter: `${NODE_COMMENT}
def lowest_common_ancestor(root, p, q):
    # Return the value of the deepest node that has both p and q below it.
    pass
`,
    statement: `You get the root of a binary tree and two values, \`p\` and \`q\`. Every value in the tree is different, and both \`p\` and \`q\` appear in it. Return the value of their **lowest common ancestor**: the deepest node that has both \`p\` and \`q\` below it.

- A node counts as being below itself. So if \`q\` sits somewhere under the node holding \`p\`, the answer is \`p\`.
- The tree is an ordinary binary tree, not a search tree. The values are in no particular order.
- \`p\`, \`q\`, and the answer are all values. Return a number, not a node.

${TREE_FORMAT} ${RECEIVES} \`p\` and \`q\` arrive as plain numbers.

Trees in the tests go up to about 66,000 nodes, and some are hundreds of rows deep.`,
    examples: [
      {
        call: `lowest_common_ancestor(${py(LCA_TREE)}, 3, 7)`,
        result: "2",
        why: "7 is the left child of 2, and 3 is below 2 on its right side. No deeper node has both.",
      },
      { call: `lowest_common_ancestor(${py(LCA_TREE)}, 8, 1)`, result: "6", why: "8 is on the root's left side and 1 is on its right side." },
      { call: `lowest_common_ancestor(${py(LCA_TREE)}, 4, 8)`, result: "4", why: "8 is below 4, and 4 counts as below itself." },
    ],
    constraints: [
      "2 <= number of nodes <= 70,000",
      "The tree is at most 500 levels deep.",
      "All values are different, and -1,000,000 <= node value <= 1,000,000",
      "p != q, and both are in the tree.",
    ],
    tests: [
      { args: [LCA_TREE, 3, 7], expected: 2, label: "one value on each side of an inner node" },
      { args: [LCA_TREE, 8, 1], expected: 6, label: "one value on each side of the root" },
      { args: [LCA_TREE, 4, 8], expected: 4, label: "one value sits below the other" },
      { args: [LCA_TREE, 3, 8], expected: 4, label: "two leaves with the same parent", hidden: true },
      { args: [LCA_TREE, 1, 6], expected: 6, label: "one of the values is the root", hidden: true },
      { args: [[5, null, -3], -3, 5], expected: 5, label: "two nodes, one negative", hidden: true },
      {
        argsPy: "([1] + [x for i in range(2, 451) for x in (i, None)], 450, 300)",
        expected: 300,
        label: "a path 450 nodes long",
        hidden: true,
      },
      { argsPy: "(list(range(1, 20001)), 16384, 20000)", expected: 4, label: "20,000 nodes, two leaves far apart", hidden: true },
      {
        // A 440-node path leaning right, with a full tree of 65,535 nodes hanging below it.
        // Both values are near the far right of the bottom row.
        argsPy: "([1] + [x for i in range(2, 441) for x in (None, i)] + [None] + list(range(441, 65976)), 65441, 65841)",
        expected: 503,
        label: "a long path above a 65,535-node bushy tree",
        hidden: true,
      },
    ],
    parSeconds: 840,
    pattern: "tree",
    prep: ["classes", "trees", "recursion", "big-o"],
    hints: {
      nudge: "Think about what each part of the tree could report back about the two values it holds. Where do a report from the left side and a report from the right side first meet?",
      blueprint: [
        "Write a helper that searches the tree under a node and returns a node or None.",
        "If the node is None, return None. If its value is p or q, return the node itself without looking further down: whatever is below it, this node is either one of the values or the answer.",
        "Otherwise search the left side and the right side.",
        "If both sides returned a node, one value is on each side, so this node is the answer. Return it.",
        "If only one side returned a node, pass that node up unchanged. If neither did, return None.",
        "Call the helper on the root and return the value of the node it gives back.",
      ],
    },
    debrief: {
      summary:
        "Each call reports the most useful thing it found below it: nothing, one of the two values, or the answer. The first node that receives a report from both sides is the deepest one with both values below it, and from there the answer is passed straight up. Stopping at a node that holds p or q is safe, because if the other value is below it, that node is the answer.",
      time: "O(n)",
      space: "O(h), where h is the height of the tree",
      interviewTip:
        "Ask first whether the tree is a search tree. If it were, you could steer left or right by comparing values and skip most of the tree. Here it is not, so say that both sides must be searched. Also confirm that both values are always present: stopping early at a match relies on that promise.",
    },
    demo: () => {
      const film = new Film();
      const root = readTree(LCA_TREE)!;
      const [p, q] = [3, 7];
      const pNode = nodeWith(root, p);
      const qNode = nodeWith(root, q);
      const holds = (node: TNode | null, target: TNode) => preorder(node).includes(target);
      film.add(
        `Every value in this tree is different, and the two values to look for are ${p} and ${q}. The values are in no order, so a node's value says nothing about where the others are.`,
        tree(LCA_TREE, { tones: { [pNode.index]: "lit", [qNode.index]: "lit" } }),
        text("p", p),
        text("q", q),
      );
      // Check every node the plain way: does the part of the tree under it hold both?
      const shared = preorder(root).filter((n) => holds(n, pNode) && holds(n, qNode));
      const deepest = shared.reduce((a, b) => (b.depth > a.depth ? b : a));
      film.add(
        `The root, ${root.value}, has every node below it, so it has both ${p} and ${q} below it. It is a common ancestor, but there may be a deeper one.`,
        tree(LCA_TREE, { tones: { [root.index]: "lit", [pNode.index]: "cool", [qNode.index]: "cool" } }),
        text("p", p),
        text("q", q),
      );
      const sideOf = (node: TNode, target: TNode) => (target === node ? "is the node itself" : holds(node.left, target) ? "is on its left side" : "is on its right side");
      for (const node of shared.filter((n) => n !== root)) {
        film.add(
          `${node.value} has both below it too: ${q} ${sideOf(node, qNode)}, and ${p} ${sideOf(node, pNode)}. It is deeper than ${node.parent!.value}.`,
          tree(LCA_TREE, { tones: { ...toneNodes(preorder(node), "cool"), [node.index]: "lit" } }),
          text("p", p),
          text("q", q),
        );
      }
      const holdsOnly = (child: TNode) =>
        `the part under ${child.value} holds ${[pNode, qNode].filter((t) => holds(child, t)).map((t) => t.value).join(" and ") || "neither"}`;
      film.add(
        `Neither child of ${deepest.value} has both: ${andList(childrenOf(deepest).map(holdsOnly))}. So ${deepest.value} is the deepest node with both below it. The answer is ${deepest.value}.`,
        tree(LCA_TREE, { tones: { [deepest.index]: "good", [pNode.index]: "cool", [qNode.index]: "cool" } }),
        text("answer", deepest.value, "good"),
      );
      const [p2, q2] = [4, 8];
      const upper = nodeWith(root, p2);
      film.add(
        `A node counts as below itself. With ${p2} and ${q2}, ${q2} sits under ${p2}, so ${p2} has both below it and the answer is ${p2}.`,
        tree(LCA_TREE, { tones: { [upper.index]: "good", [nodeWith(root, q2).index]: "cool" } }),
        text("p", p2),
        text("q", q2),
        text("answer", p2, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const root = readTree(LCA_TREE)!;
      const [p, q] = [3, 7];
      const mapLabel = "what each node reports up";
      const reports: [number, string][] = [];
      const state = new Map<TNode, Tone>();
      const picture = (current: TNode) => {
        const tones: Record<number, Tone> = {};
        for (const [node, t] of state) tones[node.index] = t;
        tones[current.index] = "lit";
        return tree(LCA_TREE, { pointers: { here: current.index }, tones });
      };
      const record = (node: TNode, report: string, t: Tone | null, note: string) => {
        reports.push([node.value, report]);
        film.add(note, picture(node), dict(reports, { label: mapLabel, tones: { [String(node.value)]: "lit" } }));
        if (t) state.set(node, t);
      };
      film.add(
        `Ask every node one question about the part of the tree under it: did you find ${p}, ${q}, or both? Children answer before their parent, and each node reports one thing up.`,
        tree(LCA_TREE, { tones: { [nodeWith(root, p).index]: "cool", [nodeWith(root, q).index]: "cool" } }),
        dict([], { label: mapLabel }),
      );
      let answer: TNode | null = null;
      const search = (node: TNode | null): TNode | null => {
        if (!node) return null;
        const v = node.value;
        if (v === p || v === q) {
          record(
            node,
            `found ${v}`,
            "cool",
            `${v} is one of the two values. It reports itself up at once without looking further down: if the other value were below it, ${v} would be the answer anyway.`,
          );
          return node;
        }
        const l = search(node.left);
        const r = search(node.right);
        if (l && r) {
          answer = node;
          record(
            node,
            `answer ${v}`,
            "good",
            `${v} hears ${l.value} from its left side and ${r.value} from its right side. One value on each side means ${v} is the deepest node with both below it.`,
          );
          return node;
        }
        const up = l ?? r;
        const side = l ? "left" : "right";
        if (!up) {
          record(
            node,
            "nothing",
            "dim",
            isLeaf(node)
              ? `${v} is not one of the values and has nothing below it. It reports nothing.`
              : `${v} is not one of the values, and nothing came up from below it. It reports nothing.`,
          );
        } else if (up === answer) {
          record(node, `answer ${up.value}`, null, `${v} hears from its ${side} side that the answer, ${up.value}, has been found. It passes the answer up unchanged.`);
        } else {
          record(node, `found ${up.value}`, "cool", `${v} hears ${up.value} from its ${side} side and nothing from the other. It passes ${up.value} up.`);
        }
        return up;
      };
      const result = search(root)!;
      film.add(
        `The root reports ${result.value}, so the answer is ${result.value}. Each node was visited at most once, and a node holding one of the values ended the search below it.`,
        tree(LCA_TREE, { tones: { [result.index]: "good", [nodeWith(root, p).index]: "cool", [nodeWith(root, q).index]: "cool" } }),
        dict(reports, { label: mapLabel, tones: { [String(root.value)]: "good" } }),
        text("answer", result.value, "good"),
      );
      return film.frames;
    },
  },

  {
    id: "max-path-sum",
    tier: 5,
    table: "trees",
    title: "Best Path Sum",
    blurb: "Find the chain of connected nodes whose values add up to the most.",
    fn: "max_path_sum",
    io: { args: ["tree"] },
    starter: `${NODE_COMMENT}
def max_path_sum(root):
    # Return the largest sum of the values along any one path in the tree.
    pass
`,
    statement: `You get the root of a binary tree whose nodes hold whole numbers, some of them negative. Return the largest sum you can get by adding up the values along one **path**.

A path is a chain of nodes in which each node is joined to the next by a parent and child link, and no node is used twice.

- A path has at least one node. A single node on its own is a path.
- A path does not have to include the root, and it does not have to end at a leaf.
- A path can climb to a node and come back down its other side, but it cannot split into branches.
- The tree always has at least one node.

${TREE_FORMAT} ${RECEIVES}

Trees in the tests go past 130,000 nodes, and some are hundreds of rows deep.`,
    examples: [
      { call: `max_path_sum(${py(PATH_TREE)})`, result: "18", why: "The path 5, 7, 6 sums to 18. It never touches the root." },
      { call: "max_path_sum([1, -2, 3])", result: "4", why: "1 and 3 together. Adding -2 as well would lower the sum." },
      { call: "max_path_sum([-5, -2, -9])", result: "-2", why: "Every value is negative, so the best path is the single node -2." },
    ],
    constraints: ["1 <= number of nodes <= 140,000", "The tree is at most 500 levels deep.", "-1,000 <= node value <= 1,000"],
    tests: [
      { args: [PATH_TREE], expected: 18, label: "the best path avoids the root" },
      { args: [[1, -2, 3]], expected: 4, label: "leave out a side that lowers the sum" },
      { args: [[-5, -2, -9]], expected: -2, label: "every value is negative" },
      { args: [[-12]], expected: -12, label: "a single negative node", hidden: true },
      { args: [[5, -2, -3, 10, null, null, 9]], expected: 19, label: "the best path crosses negative nodes", hidden: true },
      { args: [[1, 2, null, 3, 4]], expected: 9, label: "the best path turns below the root", hidden: true },
      {
        argsPy: "([-1000] + [x for i in range(1, 450) for x in (-1000 + i % 7, None)],)",
        expected: -994,
        label: "a 450-node path of negative values",
        hidden: true,
      },
      {
        argsPy: "([5] + [x for i in range(2, 401) for x in (((i * 37) % 21 - 10, None) if i % 2 == 0 else (None, (i * 37) % 21 - 10))],)",
        expected: 23,
        label: "a zigzag path 400 nodes long",
        hidden: true,
      },
      { argsPy: "([(k * 7919) % 2001 - 1000 for k in range(20000)],)", expected: 14350, label: "20,000 nodes", hidden: true },
      {
        // A 400-node path leaning right, with a full tree of 131,071 nodes hanging below it.
        argsPy:
          "(lambda v: ([v[0]] + [x for i in range(1, 400) for x in (None, v[i])] + [None] + v[400:],))([(k * 7919) % 2001 - 1000 for k in range(131471)])",
        expected: 17111,
        label: "a long path above a 131,071-node bushy tree",
        hidden: true,
      },
    ],
    parSeconds: 1080,
    pattern: "tree",
    prep: ["classes", "trees", "recursion", "big-o"],
    hints: {
      nudge: "Two different numbers matter at each node: the best path that turns at this node, and the best run this node can offer its parent, which can only use one of its sides. A side that adds up to less than zero is better left out.",
      blueprint: [
        "Keep the best sum seen so far in a variable, starting at the root's value. Do not start it at 0: if every value is negative, the answer is negative.",
        "Write a helper that returns the best sum of a run that starts at a node and only goes down. For None it returns 0.",
        "In the helper, get the best downward runs from the left and right children. If either is below zero, use zero instead, which leaves that side out.",
        "A path that turns at this node uses both sides: the node's value plus both of those numbers. Compare it with the best so far.",
        "Return the node's value plus the larger of the two sides. The parent can continue only one side, because a path cannot split.",
        "Call the helper on the root, then return the best sum.",
      ],
    },
    debrief: {
      summary:
        "Every path has exactly one highest node, where it turns. At that node the best path is the node itself plus the best downward run on each side, leaving out any side that sums below zero. One bottom-up pass works out the best downward run for every node and tries every node as the turning point, so every path is accounted for without listing them all.",
      time: "O(n)",
      space: "O(h), where h is the height of the tree",
      interviewTip:
        "Name the two quantities out loud: what a node returns to its parent, which uses one side, and what it records as a candidate answer, which may use both. Mixing them up is the usual mistake. Then walk through an all-negative tree to show that your starting value is right.",
    },
    demo: () => {
      const film = new Film();
      const root = readTree(PATH_TREE)!;
      const by = (v: number) => nodeWith(root, v);
      // A small tree has few paths: one for every pair of end nodes. List them all and keep the best.
      const bestPath = (top: TNode) => {
        const all = preorder(top);
        let best = [top];
        for (let i = 0; i < all.length; i++) {
          for (let j = i; j < all.length; j++) {
            const path = pathBetween(all[i], all[j]);
            if (sumOf(path) > sumOf(best)) best = path;
          }
        }
        return best;
      };
      film.add(
        "Each node holds a number, and some are negative. A path is a chain of nodes joined by parent and child links, with no node used twice.",
        tree(PATH_TREE),
      );
      const through = pathBetween(by(3), by(7));
      film.add(
        `One path: ${seq(through)}. It climbs from ${through[0].value} up to ${root.value} and comes back down to ${through[through.length - 1].value}. It sums to ${sumOf(through)}.`,
        tree(PATH_TREE, { tones: toneNodes(through, "lit") }),
        text("sum", sumOf(through)),
      );
      film.add(
        `A path does not have to start or end at the root or at a leaf, and a single node is a path too. ${by(7).value} on its own sums to ${by(7).value}.`,
        tree(PATH_TREE, { tones: { [by(7).index]: "lit" } }),
        text("sum", by(7).value),
      );
      const hub = by(7);
      const fork = [hub, ...childrenOf(hub), hub.parent!];
      film.add(
        `This is not a path. ${andList(fork.slice(1).map((n) => n.value))} all join at ${hub.value}, so ${hub.value} would need three links. A path can turn at a node, but it cannot split.`,
        tree(PATH_TREE, { tones: toneNodes(fork, "hot") }),
      );
      const best = bestPath(root);
      film.add(
        `Of every path in this tree, ${seq(best)} has the largest sum: ${sumOf(best)}.${best.includes(root) ? "" : " It never touches the root."} The answer is ${sumOf(best)}.`,
        tree(PATH_TREE, { tones: toneNodes(best, "good") }),
        text("sum", sumOf(best), "good"),
        text("answer", sumOf(best), "good"),
      );
      const gloomy: Slot[] = [-5, -2, -9];
      const gloomyBest = bestPath(readTree(gloomy)!);
      film.add(
        `When every value is negative, each extra node only lowers the sum. The best path is the single largest value, ${seq(gloomyBest)}.`,
        tree(gloomy, { tones: toneNodes(gloomyBest, "good") }),
        text("answer", sumOf(gloomyBest), "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const root = readTree(PATH_TREE)!;
      const mapLabel = "best run each node offers its parent";
      const offer = new Map<TNode, number>();
      const run = new Map<TNode, TNode[]>();
      const offers: [number, number][] = [];
      let best: number | null = null;
      let bestPath: TNode[] = [];
      film.add(
        "Every path has one highest node, where it turns. Work from the bottom up. At each node, find the best run going down each side, then try the path that turns there.",
        tree(PATH_TREE),
        dict([], { label: mapLabel }),
        text("best path so far", "none yet"),
      );
      for (const node of postorder(root)) {
        const v = node.value;
        const sides = (["left", "right"] as const).filter((side) => node[side] !== null);
        const gain = (side: "left" | "right") => Math.max(node[side] ? offer.get(node[side]!)! : 0, 0);
        const l = gain("left");
        const r = gain("right");
        const leftRun = l > 0 ? run.get(node.left!)! : [];
        const rightRun = r > 0 ? run.get(node.right!)! : [];
        const turnPath = [...[...leftRun].reverse(), node, ...rightRun];
        const turn = v + l + r;
        const up = v + Math.max(l, r);
        run.set(node, [node, ...(l >= r ? leftRun : rightRun)]);
        const improved = best === null || turn > best;
        if (improved) {
          best = turn;
          bestPath = turnPath;
        }
        const verdict = improved ? "the best so far" : `less than ${best}`;
        let note: string;
        if (sides.length === 0) {
          note = `${v} is a leaf. The path that turns here is ${v} alone, so it sums to ${v}, ${verdict}. It offers its parent a run of ${v}.`;
        } else {
          const parts = sides.map((side) => {
            const raw = offer.get(node[side]!)!;
            return raw < 0 ? `the ${side} side offers ${raw}, which would only lower a sum, so leave it out` : `the ${side} side offers ${raw}`;
          });
          const passUp = node === root ? "The root has no parent, so nothing more is offered." : Math.max(l, r) > 0 ? `Its parent can use only one side: ${v} + ${Math.max(l, r)} = ${up}.` : `It offers its parent only itself: ${up}.`;
          note = `At ${v}, ${parts.join(", and ")}. The path that turns here${turnPath.length > 1 ? `, ${seq(turnPath)},` : ""} sums to ${turn}, ${verdict}. ${passUp}`;
        }
        offer.set(node, up);
        offers.push([v, up]);
        const kids = childrenOf(node);
        const dropped = kids.filter((k) => offer.get(k)! < 0);
        const finished = [...offer.keys()].filter((n) => n !== node && !kids.includes(n));
        film.add(
          note,
          tree(PATH_TREE, {
            pointers: { here: node.index },
            tones: { ...toneNodes(finished, "dim"), ...toneNodes(turnPath, "cool"), ...toneNodes(dropped, "hot"), [node.index]: "lit" },
          }),
          dict(offers, { label: mapLabel, tones: { [String(v)]: "lit" } }),
          text("best path so far", best!, improved ? "good" : undefined),
        );
      }
      film.add(
        `Every node was tried once as the turning point, so every path was counted. The best is ${best}, from ${seq(bestPath)}${bestPath.includes(root) ? "" : ", which never touches the root"}.`,
        tree(PATH_TREE, { tones: toneNodes(bestPath, "good") }),
        dict(offers, { label: mapLabel }),
        text("answer", best!, "good"),
      );
      return film.frames;
    },
  },
];
