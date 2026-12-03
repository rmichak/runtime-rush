import { Film, cells, chain, dict, grid, layoutTree, span, text, tone, tree, type Tone } from "@/lib/viz";
import type { Primer } from "./types";

/** A node of a binary tree, for building film frames. */
interface Node<T> {
  val: T;
  left: Node<T> | null;
  right: Node<T> | null;
}

/**
 * A tree written the way the game writes it: level order, null for a missing
 * child, nothing listed below a missing node, trailing nulls dropped. Also
 * gives each node's index in that list, which is what tree tones use.
 */
function levelOrder<T extends string | number>(root: Node<T> | null): { values: (T | null)[]; at: Map<Node<T>, number> } {
  const values: (T | null)[] = [];
  const at = new Map<Node<T>, number>();
  const queue: (Node<T> | null)[] = root ? [root] : [];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    if (node === null) {
      values.push(null);
      continue;
    }
    at.set(node, values.length);
    values.push(node.val);
    queue.push(node.left, node.right);
  }
  while (values.length > 0 && values[values.length - 1] === null) values.pop();
  return { values, at };
}

/** Every node in a subtree, the root included. */
function subtree<T>(root: Node<T> | null): Node<T>[] {
  return root ? [root, ...subtree(root.left), ...subtree(root.right)] : [];
}

const linkedLists: Primer = {
  id: "linked-lists",
  title: "Linked Lists",
  group: "structures",
  gist: "A linked list is a chain of nodes. Each node holds one value and a link to the next node, and the last node links to None.",
  body: `A Python list keeps its items side by side, so it can jump straight to position 5. A **linked list** keeps each item in a small object of its own, called a **node**. Each node holds a value and a link to the next node. Picture a train: each carriage is coupled to the one behind it.

- The first node is the **head**. Hold on to the head and you can reach every node.
- The last node links to \`None\`. That is how you know you have reached the end.
- To visit every value, start at the head and follow the links in a loop until you reach \`None\`.

The game's linked-list levels hand you a \`ListNode\`, with the value in \`.val\` and the link in \`.next\`.

Good at: once you stand at a node, adding or removing the node after it changes one or two links, the same small job however long the chain is, \`O(1)\`. A Python list has to shift every later item along to make room or close the gap.

Bad at: there is no jumping to position i. You walk from the head one link at a time, \`O(n)\` steps. Even the length takes a full walk.

In a **singly linked** list each node links only forward. In a **doubly linked** list each node also has a \`prev\` link back to the node before it, so you can walk both ways and unhook a node using only that node. The price is a second link to keep correct on every change.`,
  snippets: [
    {
      caption: "Build a short chain by hand",
      code: `class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

head = ListNode("engine", ListNode("mail", ListNode("diner")))
print(head.val)                # engine
print(head.next.val)           # mail
print(head.next.next.val)      # diner
print(head.next.next.next)     # None   (the end)`,
    },
    {
      caption: "Walk it from the head",
      code: `class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

head = ListNode("engine", ListNode("mail", ListNode("diner")))
node = head                    # keep head where it is
while node is not None:
    print(node.val)
    node = node.next           # follow the link
# engine
# mail
# diner`,
    },
    {
      caption: "Add a node after a known one",
      code: `class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

engine = ListNode("engine", ListNode("diner"))
mail = ListNode("mail")
mail.next = engine.next        # first: mail links to diner
engine.next = mail             # then: engine links to mail
print(engine.next.val, engine.next.next.val)   # mail diner`,
    },
    {
      caption: "Remove the node after a known one",
      code: `class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

head = ListNode("engine", ListNode("mail", ListNode("diner")))
head.next = head.next.next     # engine now skips over mail
node = head
while node is not None:
    print(node.val)
    node = node.next
# engine
# diner`,
    },
  ],
  pitfalls: [
    "Moving `head` while walking. Use a separate name such as `node` for the walk, or you lose your only way back to the start of the chain.",
    "Changing links in the wrong order. When adding a node, link it to the rest of the chain first. Relink the node before it first and the rest of the chain is lost.",
    "Forgetting the empty list. An empty linked list is `None`, not a node, so `head.val` raises `AttributeError`. Check `if head is None` first.",
    "Looping with `while node.next:` to visit every value. It stops on the last node before reading it, and fails at once on an empty list.",
  ],
  links: [
    { label: "Wikipedia: Linked list", href: "https://en.wikipedia.org/wiki/Linked_list" },
    { label: "Wikipedia: Doubly linked list", href: "https://en.wikipedia.org/wiki/Doubly_linked_list" },
    { label: "Python wiki: Time complexity", href: "https://wiki.python.org/moin/TimeComplexity" },
  ],
  film: () => {
    const film = new Film();
    const label = "a train as a linked list";
    const cars = ["engine", "coal", "mail", "diner"];
    film.add(
      "A train as a linked list. Each node holds one car and a link to the next node. The first node is the head, and the last one links to None.",
      chain(cars, { label, pointers: { head: 0 } }),
    );
    const read: string[] = [];
    for (let i = 0; i <= cars.length; i++) {
      const tones: Record<number, Tone> = tone(span(0, i - 1), "dim");
      if (i < cars.length) {
        tones[i] = "lit";
        read.push(cars[i]);
      }
      const note =
        i === 0
          ? `Start at the head and read its value, ${cars[0]}.`
          : i < cars.length
            ? `Follow the link to the next node and read ${cars[i]}.`
            : `The link out of ${cars[cars.length - 1]} is None, so the walk stops. Every node was read once, in order.`;
      film.add(note, chain(cars, { label, pointers: { head: 0, node: i }, tones }), text("read so far", read.join(", "), i < cars.length ? "cool" : "good"));
    }
    const after = 1;
    const added = "baggage";
    film.add(
      `Add a ${added} car after ${cars[after]}. Make the new node and link it to ${cars[after + 1]}, the node that comes after ${cars[after]}. The chain itself has not changed yet.`,
      chain(cars, { label, tones: { [after]: "cool", [after + 1]: "cool" } }),
      text("new node", `${added}, linked to ${cars[after + 1]}`, "lit"),
    );
    const longer = [...cars.slice(0, after + 1), added, ...cars.slice(after + 1)];
    film.add(
      `Now point ${cars[after]} at the new node. Two links changed, and no other node moved. That is the same small job however long the train is.`,
      chain(longer, { label, tones: { [after]: "cool", [after + 1]: "good" } }),
    );
    const shifted = span(after + 2, longer.length - 1);
    film.add(
      `A Python list keeps its items side by side. To fit ${added} in, every item after it, ${shifted.map((i) => longer[i]).join(" and ")}, has to shift one place along. In a long list that is a lot of moving.`,
      cells(longer, { label: "the same train as a Python list", index: true, tones: { [after + 1]: "good", ...tone(shifted, "lit") } }),
    );
    const target = 3;
    film.add(
      `The price of links: there is no jumping to a position. To reach the car at position ${target}, a walk starts at the head and follows ${target} links. A Python list goes straight there.`,
      chain(longer, { label, pointers: { head: 0, node: target }, tones: { ...tone(span(0, target - 1), "dim"), [target]: "lit" } }),
    );
    return film.frames;
  },
};

const trees: Primer = {
  id: "trees",
  title: "Trees",
  group: "structures",
  gist: "A tree holds things that branch. One node sits at the top, called the root, and every other node hangs below exactly one parent.",
  body: `A tree holds things that branch: a family tree, an org chart, the folders on a computer. Each item is a **node**. The node at the top is the **root**. A node directly below another is its **child**, and the one above is its **parent**. Every node except the root has exactly one parent. A node with no children is a **leaf**.

A node together with everything below it is a **subtree**, a whole tree in its own right. The **depth** of a node is the number of steps down from the root, so the root has depth 0. The **height** of a tree is the number of steps from the root down to its deepest leaf. Some sources count nodes instead of steps, so check which a question means.

In a **binary tree** each node has at most two children, called left and right. The game's tree levels hand you a \`TreeNode\` with \`.val\`, \`.left\` and \`.right\`, and a missing child is \`None\`.

Because every subtree is a tree in its own right, trees suit functions that call themselves. The Recursion page covers how those work.

The game writes a tree as a list, level by level, left to right, with \`None\` for a missing child. \`[1, 2, 3, None, 4]\` is a root 1 with children 2 and 3, then the children of 2: none on the left, 4 on the right. Nothing is listed below a missing node, and \`None\`s at the very end are left off.`,
  snippets: [
    {
      caption: "Build a small tree by hand",
      code: `class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

fay = TreeNode("Fay")
cal = TreeNode("Cal", None, fay)   # no left child, Fay on the right
root = TreeNode("Ada", TreeNode("Ben"), cal)
print(root.val)                    # Ada    (the root)
print(root.right.right.val)        # Fay
print(cal.left)                    # None   (a missing child)
print(fay.left is None and fay.right is None)   # True: a leaf`,
    },
    {
      caption: "The list [1, 2, 3, None, 4] by hand",
      code: `class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

root = TreeNode(1)                 # level 0
root.left = TreeNode(2)            # level 1, left
root.right = TreeNode(3)           # level 1, right
root.left.right = TreeNode(4)      # level 2: 2 has no left child
print(root.left.left)              # None
print(root.left.right.val)         # 4
print(root.right.left, root.right.right)   # None None`,
    },
    {
      caption: "Trees with more than two children",
      code: `class Folder:
    def __init__(self, name):
        self.name = name
        self.children = []         # any number of children

home = Folder("home")
docs, music = Folder("docs"), Folder("music")
home.children += [docs, music]
docs.children.append(Folder("taxes"))
print([f.name for f in home.children])   # ['docs', 'music']
print(len(music.children))               # 0: music is a leaf`,
    },
  ],
  pitfalls: [
    "Reading `.val` on a child without checking that it exists. A missing child is `None`, and `None.val` raises `AttributeError`.",
    "Mixing up depth and height. Depth counts down from the root to one node. Height counts from the root down to the deepest leaf.",
    "Reading the list form like a heap, where the children of position i sit at 2i + 1 and 2i + 2. Nothing is listed below a missing node, so that rule breaks once a node is missing.",
    "Expecting a binary tree to be sorted. Only a binary search tree keeps smaller values on the left. An ordinary binary tree can hold its values in any order.",
  ],
  links: [
    { label: "Wikipedia: Tree (abstract data type)", href: "https://en.wikipedia.org/wiki/Tree_(abstract_data_type)" },
    { label: "Wikipedia: Binary tree", href: "https://en.wikipedia.org/wiki/Binary_tree" },
  ],
  film: () => {
    const film = new Film();
    const values = ["Ada", "Ben", "Cal", "Dee", "Eve", null, "Fay", "Gus"];
    const label = "who reports to whom";
    const spots = layoutTree(values);
    const byName = (name: string) => spots.find((spot) => spot.value === name)!;
    const childrenOf = (index: number) => spots.filter((spot) => spot.parent === index);
    const below = (index: number): number[] => [index, ...childrenOf(index).flatMap((child) => below(child.index))];
    const names = (list: { value: string | number }[]) => {
      const all = list.map((spot) => String(spot.value));
      return all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}` : all[0];
    };
    const root = spots.find((spot) => spot.parent === -1)!;
    film.add(
      `A tree of who reports to whom. The node at the top, ${root.value}, is the root. Every other node hangs below exactly one parent.`,
      tree(values, { label, tones: { [root.index]: "lit" }, pointers: { root: root.index } }),
    );
    const ben = byName("Ben");
    const kids = childrenOf(ben.index);
    film.add(
      `${ben.value}'s children are ${names(kids)}, and ${ben.value} is their parent. In a binary tree a node has at most two children, called left and right.`,
      tree(values, { label, tones: { [ben.index]: "lit", ...tone(kids.map((kid) => kid.index), "cool") } }),
    );
    const leaves = spots.filter((spot) => childrenOf(spot.index).length === 0).sort((a, b) => a.index - b.index);
    film.add(
      `A node with no children is a leaf. This tree has ${leaves.length} leaves: ${names(leaves)}.`,
      tree(values, { label, tones: tone(leaves.map((leaf) => leaf.index), "good") }),
    );
    const cal = byName("Cal");
    const calTree = below(cal.index);
    film.add(
      `${cal.value} and everything below ${cal.value} form a subtree. It is a whole tree in its own right, with ${cal.value} as its root.`,
      tree(values, { label, tones: { ...tone(span(0, values.length - 1).filter((i) => values[i] !== null), "dim"), ...tone(calTree, "lit") } }),
    );
    const atTwo = spots.filter((spot) => spot.depth === 2);
    film.add(
      `Depth counts the steps down from the root. ${root.value} is at depth 0. ${names(atTwo)} are two steps down, at depth 2.`,
      tree(values, { label, tones: { [root.index]: "cool", ...tone(atTwo.map((spot) => spot.index), "lit") } }),
    );
    const deepest = spots.reduce((best, spot) => (spot.depth > best.depth ? spot : best));
    const path: number[] = [];
    for (let at = deepest.index; at !== -1; at = spots.find((spot) => spot.index === at)!.parent) path.unshift(at);
    film.add(
      `Height is the number of steps from the root down to the deepest leaf. ${deepest.value} is ${deepest.depth} steps down, deeper than any other node, so the height is ${deepest.depth}. Counted in nodes, that path has ${path.length}.`,
      tree(values, { label, tones: tone(path, "lit") }),
    );
    const listed = values.map((value) => value ?? "None");
    const missing = values.flatMap((value, i) => (value === null ? [i] : []));
    film.add(
      `The game writes a tree as a list, level by level, left to right. ${root.value} comes first, then ${root.value}'s children, ${names(childrenOf(root.index))}.`,
      tree(values, { label, tones: { [root.index]: "cool", ...tone(childrenOf(root.index).map((s) => s.index), "lit") } }),
      cells(listed, { label: "as a list", tones: { 0: "cool", 1: "lit", 2: "lit" } }),
    );
    const levelTwo = span(3, 6);
    film.add(
      `Next come the children of ${names(childrenOf(root.index))}, in that order. ${cal.value} has no left child, so that spot is written None.`,
      tree(values, { label, tones: tone(levelTwo.filter((i) => values[i] !== null), "lit") }),
      cells(listed, { label: "as a list", tones: { ...tone(span(0, 2), "dim"), ...tone(levelTwo, "lit"), ...tone(missing, "hot") } }),
    );
    const last = values.length - 1;
    film.add(
      `Last comes ${values[last]}, the left child of ${spots.find((spot) => spot.index === spots.find((s) => s.index === last)!.parent)!.value}. Nothing is written below a missing node, and the Nones at the very end are left off.`,
      tree(values, { label, tones: { [last]: "lit" } }),
      cells(listed, { label: "as a list", tones: { ...tone(span(0, last - 1), "dim"), [last]: "lit" } }),
    );
    return film.frames;
  },
};

/** Puts a value in a binary search tree and returns the root. Smaller goes left; anything else goes right. */
function bstInsert(root: Node<number> | null, val: number): Node<number> {
  const fresh: Node<number> = { val, left: null, right: null };
  if (!root) return fresh;
  let node = root;
  for (;;) {
    if (val < node.val) {
      if (!node.left) {
        node.left = fresh;
        return root;
      }
      node = node.left;
    } else {
      if (!node.right) {
        node.right = fresh;
        return root;
      }
      node = node.right;
    }
  }
}

const bstFrom = (values: number[]): Node<number> | null => values.reduce<Node<number> | null>((root, v) => bstInsert(root, v), null);

const binarySearchTrees: Primer = {
  id: "binary-search-trees",
  title: "Binary Search Trees",
  group: "structures",
  gist: "A binary search tree keeps its values in order: at every node, smaller values sit to the left and larger values sit to the right.",
  body: `A **binary search tree**, or BST, is a binary tree that keeps one rule at every node: every value in its left subtree is smaller than the node, and every value in its right subtree is larger. That means everything on that side, all the way down, not only the two children.

The rule makes lookups quick. Start at the root and compare the value you want with the node:

- Equal: found it.
- Smaller: it can only be on the left, so step left.
- Larger: step right.
- You stepped onto \`None\`: the value is not in the tree.

Each step rules out a whole subtree, much as binary search on a sorted list rules out half of it. An insert walks the same path, and where the walk falls off the tree, the new node fills that empty spot. Nothing else moves.

The speed depends on the shape. In a **balanced** tree the two sides of every node are about the same size, so the height is about log n: a million values, about 20 steps, \`O(log n)\`. Insert values that are already sorted, though, and each one goes to the right of the last. The tree becomes a lopsided chain, and a lookup can take n steps. Self-balancing trees, such as red-black and AVL trees, reshape themselves to prevent that. Python has none built in.`,
  snippets: [
    {
      caption: "Look a value up",
      code: `class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right

root = TreeNode(50, TreeNode(30, TreeNode(20), TreeNode(40)),
                TreeNode(70, None, TreeNode(80)))
node, want = root, 40
while node is not None and node.val != want:
    print("at", node.val)
    node = node.left if want < node.val else node.right
print("found" if node else "not in the tree")
# at 50
# at 30
# found`,
    },
    {
      caption: "Insert into the empty spot",
      code: `class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right

root = TreeNode(50, TreeNode(30), TreeNode(70))
val, parent, node = 40, None, root
while node is not None:            # walk as if looking 40 up
    parent = node
    node = node.left if val < node.val else node.right
if val < parent.val:               # fell off the tree below 30
    parent.left = TreeNode(val)
else:
    parent.right = TreeNode(val)
print(root.left.right.val)         # 40: left of 50, right of 30`,
    },
  ],
  pitfalls: [
    "Expecting every BST to be fast. If the values went in already sorted, every node hangs to one side, and a lookup walks through all n of them.",
    "Going the wrong way. Smaller than the node means left, larger means right. Swap them and the walk heads away from the value.",
    "Setting `node = TreeNode(val)` after walking off the tree. That only changes a local name. Attach the new node to its parent with `parent.left` or `parent.right`.",
    "Not deciding where equal values go. Pick one rule, such as no duplicates or equal goes right, and use the same rule in lookup and insert.",
  ],
  links: [
    { label: "Wikipedia: Binary search tree", href: "https://en.wikipedia.org/wiki/Binary_search_tree" },
    { label: "Wikipedia: Self-balancing search tree", href: "https://en.wikipedia.org/wiki/Self-balancing_binary_search_tree" },
  ],
  film: () => {
    const film = new Film();
    const label = "a binary search tree";
    const root = bstFrom([50, 30, 70, 20, 40, 80])!;
    const drawn = levelOrder(root);
    film.add(
      "A binary search tree. At every node, the values to the left are smaller and the values to the right are larger.",
      tree(drawn.values, { label }),
    );

    // Look a value up, one node per frame.
    const want = 40;
    const lookupTones: Record<number, Tone> = {};
    let looked = 0;
    for (let node: Node<number> | null = root; node; ) {
      looked++;
      const here = drawn.at.get(node)!;
      if (node.val === want) {
        film.add(
          `At ${node.val}: found, after looking at ${looked} of the ${drawn.at.size} nodes.`,
          tree(drawn.values, { label, tones: { ...lookupTones, [here]: "good" }, pointers: { here } }),
          text("looking for", want, "good"),
        );
        break;
      }
      const goLeft: boolean = want < node.val;
      const skipped = subtree(goLeft ? node.right : node.left).map((n) => drawn.at.get(n)!);
      for (const i of skipped) lookupTones[i] = "dim";
      const start = looked === 1 ? `Look up ${want}. Start at the root, ${node.val}. ` : `At ${node.val}. `;
      const rest = goLeft
        ? `${want} is smaller, so it can only be on the left.${skipped.length ? " The whole right side is skipped." : ""}`
        : `${want} is larger, so it can only be on the right.${skipped.length ? " The left side is skipped." : ""}`;
      film.add(start + rest, tree(drawn.values, { label, tones: { ...lookupTones, [here]: "lit" }, pointers: { here } }), text("looking for", want, "cool"));
      lookupTones[here] = "cool";
      node = goLeft ? node.left : node.right;
    }

    // Insert a value: walk until the walk falls off, then attach there.
    const add = 60;
    const walk: Node<number>[] = [];
    for (let node: Node<number> | null = root; node; node = add < node.val ? node.left : node.right) walk.push(node);
    walk.forEach((node, step) => {
      const side = add < node.val ? "left" : "right";
      const word = add < node.val ? "smaller" : "larger";
      const fellOff = step === walk.length - 1;
      const note =
        (step === 0 ? `Insert ${add}. Walk as if looking it up. ` : "") +
        `${add} is ${word} than ${node.val}, so go ${side}.` +
        (fellOff ? " There is no node there: the walk has fallen off the tree." : "");
      film.add(note, tree(drawn.values, { label, tones: { ...tone(walk.slice(0, step).map((n) => drawn.at.get(n)!), "cool"), [drawn.at.get(node)!]: "lit" } }), text("inserting", add, "cool"));
    });
    bstInsert(root, add);
    const grown = levelOrder(root);
    const fresh = [...grown.at.keys()].find((node) => node.val === add)!;
    film.add(
      `That empty spot is where ${add} goes. The rule still holds at every node, and nothing else moved.`,
      tree(grown.values, { label, tones: { [grown.at.get(fresh)!]: "good" } }),
    );

    // The same kind of values, inserted already sorted.
    const ascending = [20, 30, 40, 50, 60];
    const lopsided = bstFrom(ascending);
    const chainDrawn = levelOrder(lopsided);
    film.add(
      "Insert values that are already sorted, and each one is larger than everything before it, so it always goes right.",
      tree(chainDrawn.values, { label: "built from sorted values" }),
      cells(ascending, { label: "inserted in this order" }),
    );
    const lastOne = ascending[ascending.length - 1];
    film.add(
      `The tree has become a chain. Looking up ${lastOne} visits every node. With a million sorted values, that is a million steps instead of about twenty.`,
      tree(chainDrawn.values, { label: "built from sorted values", tones: tone([...chainDrawn.at.values()], "hot") }),
      text("looking for", lastOne, "hot"),
    );
    return film.frames;
  },
};

/** A trie held the Python way: each node a dictionary from a letter to the next node, with "$" marking a word's end. */
type Trie = Map<string, Trie | true>;

const trieAdd = (root: Trie, word: string): void => {
  let node = root;
  for (const letter of word) {
    if (!node.has(letter)) node.set(letter, new Map());
    node = node.get(letter) as Trie;
  }
  node.set("$", true);
};

/** The node reached by typing `prefix`, or null when no stored word starts that way. */
const trieWalk = (root: Trie, prefix: string): Trie | null => {
  let node: Trie = root;
  for (const letter of prefix) {
    const next = node.get(letter);
    if (!next || next === true) return null;
    node = next;
  }
  return node;
};

const trieKids = (node: Trie): [string, Trie][] => [...node].filter((entry): entry is [string, Trie] => entry[0] !== "$");

/** Every word below a node, in alphabetical order. */
const trieWords = (node: Trie, typed: string): string[] => [
  ...(node.has("$") ? [typed] : []),
  ...trieKids(node)
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([letter, child]) => trieWords(child, typed + letter)),
];

/** How Python would print the nested dictionary. */
const trieRepr = (node: Trie): string => `{${[...node].map(([key, value]) => `'${key}': ${value === true ? "True" : trieRepr(value)}`).join(", ")}}`;

/** Draws a trie whose nodes have at most two children: first child on the left, second on the right. */
function trieTree(root: Trie): { values: (string | null)[]; at: Map<Trie, number>; ends: number[] } {
  const nodeOf = new Map<Node<string>, Trie>();
  const build = (letter: string, trie: Trie): Node<string> => {
    const kids = trieKids(trie);
    if (kids.length > 2) throw new Error(`the trie node for "${letter}" has ${kids.length} children; a tree part draws at most two`);
    const node: Node<string> = {
      val: letter,
      left: kids[0] ? build(kids[0][0], kids[0][1]) : null,
      right: kids[1] ? build(kids[1][0], kids[1][1]) : null,
    };
    nodeOf.set(node, trie);
    return node;
  };
  const drawn = levelOrder(build("", root));
  const at = new Map<Trie, number>();
  for (const [node, index] of drawn.at) at.set(nodeOf.get(node)!, index);
  const ends = [...at].filter(([trie]) => trie.has("$")).map(([, index]) => index);
  return { values: drawn.values, at, ends };
}

/** Every trie node below `node`, `node` included. */
const trieBelow = (node: Trie): Trie[] => [node, ...trieKids(node).flatMap(([, child]) => trieBelow(child))];

const tries: Primer = {
  id: "tries",
  title: "Tries",
  group: "structures",
  gist: "A trie is a tree of letters. Words that start the same way share one path from the top, so all words with a given prefix sit in one branch.",
  body: `A phone suggests words as you type. After \`ca\` it offers car, cart and cat. To do that quickly it needs every saved word that begins with \`ca\`, without reading the whole list. A **trie** is built for that job. The name comes from re*trie*val and is usually said like "try". It is also called a prefix tree.

Each node stands for the letters typed so far, and each step down adds one letter. Words that start the same way share the same path: car, cart and cat all go through c, then a. A node also needs a **mark** that says "a word ends here", because car ends partway down the path to cart.

- Adding a word walks down one letter at a time, making any node that is missing, and marks the last node.
- Looking up a prefix walks down the same way. If a letter is missing, no saved word starts with that prefix.
- Every marked node below the one you reach is a word that starts with the prefix.

Each step is one dictionary lookup, so walking a prefix takes as many steps as the prefix has letters, whether the trie holds ten words or ten million: \`O(length)\`.

In Python a trie is usually a nested dictionary. Each node is a \`dict\` from a letter to the next node, and a key that is not a letter, such as \`"$"\`, holds the end mark.

Reach for a trie when the question is about beginnings of words: autocomplete, or many words that share prefixes.`,
  snippets: [
    {
      caption: "Shared beginnings",
      code: `# car, cart and cat, added one after another
trie = {"c": {"a": {"r": {"$": True, "t": {"$": True}},
                    "t": {"$": True}}}}
after_ca = trie["c"]["a"]
print(sorted(after_ca))        # ['r', 't']   two branches
print("$" in after_ca["r"])    # True     car is a word
print("$" in after_ca)         # False    ca is only a prefix`,
    },
    {
      caption: "List the words below a node",
      code: `def show_words(node, typed):
    if "$" in node:
        print(typed)           # a word ends here
    for letter in sorted(node):
        if letter != "$":
            show_words(node[letter], typed + letter)

after_ca = {"r": {"$": True, "t": {"$": True}}, "t": {"$": True}}
show_words(after_ca, "ca")     # the node reached by typing ca
# car
# cart
# cat`,
    },
  ],
  pitfalls: [
    "Forgetting the end mark. Without it, a trie holding cart cannot tell whether car was added as a word or is only the start of cart.",
    'Choosing an end mark that could be a letter. Keys in a node are single letters, so a mark such as `"$"` or `"end"` can never clash with one.',
    "Building the trie again for every prefix. Build it once from all the words, then answer each prefix with a short walk from the top.",
    "Expecting a trie to save memory. Each node is a whole dictionary, so a trie of words that share few beginnings can take more space than the plain list.",
  ],
  links: [
    { label: "Python tutorial: Dictionaries", href: "https://docs.python.org/3/tutorial/datastructures.html#dictionaries" },
    { label: "Wikipedia: Trie", href: "https://en.wikipedia.org/wiki/Trie" },
  ],
  film: () => {
    // Each frame shows the shape of a finished trie, not the steps that build or search it.
    const film = new Film();
    const label = "a phone's saved words";
    const trie: Trie = new Map();
    const firstWords = ["car", "cart", "cat"];
    for (const word of firstWords) trieAdd(trie, word);
    const small = trieTree(trie);
    const shared = ["c", "ca"].map((prefix) => small.at.get(trieWalk(trie, prefix)!)!);
    film.add(
      `A phone has saved ${firstWords.slice(0, -1).join(", ")} and ${firstWords[firstWords.length - 1]}. In a trie the three share one path from the top, through c and then a, and split only where they differ.`,
      tree(small.values, { label, tones: { ...tone(shared, "cool"), ...tone(small.ends, "good") }, pointers: { top: 0 } }),
    );
    const endOf = (word: string, drawn: { at: Map<Trie, number> }) => drawn.at.get(trieWalk(trie, word)!)!;
    film.add(
      "Green marks a node where a word ends. Car ends at r, partway down the path to cart. Without that mark the trie could not tell that car is a word.",
      tree(small.values, { label, tones: tone(small.ends, "good"), pointers: { top: 0, car: endOf("car", small), cart: endOf("cart", small) } }),
    );

    const moreWords = ["do", "dog"];
    for (const word of moreWords) trieAdd(trie, word);
    const full = trieTree(trie);
    const dNode = trieWalk(trie, "d")!;
    const dBranch = trieBelow(dNode).map((node) => full.at.get(node)!);
    film.add(
      `The words ${moreWords.join(" and ")} start with d, so they sit in a branch of their own. Each word is marked where it ends: ${moreWords.map((word) => `${word} at ${word[word.length - 1]}`).join(", ")}.`,
      tree(full.values, { label, tones: { ...tone(dBranch, "lit"), ...tone(full.ends, "good") }, pointers: { top: 0 } }),
    );
    const dOnly: Trie = new Map([["d", dNode]]);
    film.add(
      "In Python each node is a dictionary from a letter to the node below it, and a special key, a dollar sign, holds the mark. Here is the d branch written that way.",
      tree(full.values, { label, tones: tone(dBranch, "lit"), pointers: { top: 0 } }),
      text("the d branch", trieRepr(dOnly)),
    );

    const typed = "ca";
    const reached = trieWalk(trie, typed)!;
    const inBranch = new Set(trieBelow(reached));
    const onTheWay = new Set([...typed].map((_, i) => trieWalk(trie, typed.slice(0, i + 1))!));
    const tones: Record<number, Tone> = {};
    for (const [node, index] of full.at) {
      if (index === 0) continue;
      if (inBranch.has(node) && node.has("$")) tones[index] = "good";
      else tones[index] = inBranch.has(node) || onTheWay.has(node) ? "cool" : "dim";
    }
    const suggestions = trieWords(reached, typed);
    film.add(
      `Every saved word that starts with ${typed} sits below one node, in one branch. Its marked nodes are what the phone suggests: ${suggestions.join(", ")}. The d branch plays no part.`,
      tree(full.values, { label, tones, pointers: { top: 0, [typed]: full.at.get(reached)! } }),
      text("suggestions", suggestions.join(", "), "good"),
    );
    return film.frames;
  },
  pattern: "trie",
};

const graphs: Primer = {
  id: "graphs",
  title: "Graphs",
  group: "structures",
  gist: "A graph is a set of things, called nodes, and the connections between them, called edges. Road maps, friendships and web links are all graphs.",
  body: `A graph describes things and the connections between them: towns joined by roads, people who follow each other, web pages that link to each other. Each thing is a **node**, also called a vertex. Each connection is an **edge**. Two nodes joined by an edge are **neighbors**.

- An edge can be two-way, like a road you can drive in both directions, or one-way, like following someone who does not follow you back. A graph with one-way edges is called **directed**.
- An edge can carry a number, called its **weight**, such as the minutes a road takes to drive.

The usual way to hold a graph in Python is an **adjacency list**: a dictionary from each node to a list of its neighbors. "Where can I go from here?" is then one lookup. Questions often give the edges as a list of pairs instead, so the first job is to build that dictionary. For a two-way edge, add each end to the other's list. For a weighted edge, store (neighbor, weight) pairs.

Graphs hide inside other shapes. A grid is a graph: each cell is a node, and its neighbors are the cells touching it. A tree is a graph too, one with no loops, where exactly one path leads from the root to each node.

Unlike a tree, a graph can have loops, so a path can lead back to where it started, and some nodes may not be reachable at all. Finding your way around one is the subject of the Graph Search page.`,
  snippets: [
    {
      caption: "Build an adjacency list from pairs",
      code: `from collections import defaultdict

roads = [("Ash", "Bay"), ("Ash", "Cove"), ("Bay", "Dale")]
towns = defaultdict(list)       # a missing key starts as []
for a, b in roads:
    towns[a].append(b)
    towns[b].append(a)          # two-way: add both directions
print(towns["Ash"])             # ['Bay', 'Cove']
print(towns["Bay"])             # ['Ash', 'Dale']
print(towns["Dale"])            # ['Bay']`,
    },
    {
      caption: "One-way edges: who follows whom",
      code: `follows = [("ana", "bo"), ("bo", "ana"), ("cy", "ana")]
graph = {"ana": [], "bo": [], "cy": []}
for who, whom in follows:
    graph[who].append(whom)     # one direction only
print(graph["cy"])              # ['ana']
print(graph["ana"])             # ['bo']
print("cy" in graph["ana"])     # False: ana does not follow cy`,
    },
    {
      caption: "Weighted edges: travel times",
      code: `minutes = {
    "Ash": [("Bay", 15), ("Cove", 40)],
    "Bay": [("Ash", 15), ("Dale", 10)],
    "Cove": [("Ash", 40)],
    "Dale": [("Bay", 10)],
}
for town, time in minutes["Ash"]:
    print(town, time)
# Bay 15
# Cove 40`,
    },
    {
      caption: "A seating chart as a graph",
      code: `seats = [["ana", "bo"],
         ["cy", "dee"]]
graph = {}
for r in range(2):
    for c in range(2):
        near = []
        for nr, nc in [(r-1, c), (r+1, c), (r, c-1), (r, c+1)]:
            if 0 <= nr < 2 and 0 <= nc < 2:
                near.append(seats[nr][nc])
        graph[seats[r][c]] = near
print(graph["ana"])             # ['cy', 'bo']
print(graph["dee"])             # ['bo', 'cy']`,
    },
  ],
  pitfalls: [
    "Adding only one direction for a two-way edge. If a road joins Ash and Bay, Bay's list must hold Ash too, or nothing ever leads from Bay back to Ash.",
    "Leaving out nodes that have no edges. A town with no roads still belongs in the dictionary with an empty list, or looking it up raises `KeyError`.",
    "Searching the list of pairs every time you need a node's neighbors. That reads every edge on each question. Build the dictionary once, then each lookup is quick.",
    "Assuming there are no loops. Unlike a tree, a graph can lead back to a node you have already seen, so a walk through it has to remember where it has been.",
  ],
  links: [
    { label: "Python reference: defaultdict", href: "https://docs.python.org/3/library/collections.html#collections.defaultdict" },
    { label: "Wikipedia: Graph (abstract data type)", href: "https://en.wikipedia.org/wiki/Graph_(abstract_data_type)" },
    { label: "Wikipedia: Adjacency list", href: "https://en.wikipedia.org/wiki/Adjacency_list" },
  ],
  film: () => {
    const film = new Film();
    const roads: [string, string, number][] = [
      ["Ash", "Bay", 15],
      ["Ash", "Cove", 40],
      ["Bay", "Dale", 10],
      ["Cove", "Dale", 20],
    ];
    const roadLabel = "roads, as a list of pairs";
    const mapLabel = "neighbors of each town";
    const roadCells = (tones: Record<number, Tone>) => cells(roads.map(([a, b]) => `${a}-${b}`), { label: roadLabel, tones });
    const near = new Map<string, string[]>();
    const nearDict = (tones: Record<string, Tone> = {}) =>
      dict(
        [...near].map(([town, list]) => [town, list.join(", ")] as [string, string]),
        { label: mapLabel, tones },
      );
    film.add(
      "Roads between four towns, given as a list of pairs. Every road can be driven both ways. The adjacency list starts empty.",
      roadCells({}),
      nearDict(),
    );
    roads.forEach(([a, b], i) => {
      const fresh = [a, b].filter((town) => !near.has(town));
      for (const town of fresh) near.set(town, []);
      near.get(a)!.push(b);
      near.get(b)!.push(a);
      const note =
        i === 0
          ? `${a} to ${b}. Each town gets an empty list the first time it is seen. Then add ${b} to ${a}'s list, and ${a} to ${b}'s list.`
          : `${a} to ${b}. Add ${b} to ${a}'s list, and ${a} to ${b}'s list.${fresh.length ? ` ${fresh.join(" and ")} ${fresh.length > 1 ? "are" : "is"} new, so ${fresh.length > 1 ? "they get" : "it gets"} a list first.` : ""}`;
      film.add(note, roadCells({ ...tone(span(0, i - 1), "dim"), [i]: "lit" }), nearDict({ [a]: "lit", [b]: "lit" }));
    });
    const from = "Dale";
    film.add(
      `The adjacency list is built. Where can you drive from ${from}? One lookup answers it: ${near.get(from)!.join(" or ")}.`,
      roadCells(tone(span(0, roads.length - 1), "dim")),
      nearDict({ [from]: "good" }),
      text(`from ${from}`, near.get(from)!.join(", "), "good"),
    );

    const follows: [string, string][] = [
      ["Ana", "Bo"],
      ["Bo", "Ana"],
      ["Cy", "Ana"],
    ];
    const follow = new Map<string, string[]>();
    for (const [who] of follows) follow.set(who, []);
    for (const [who, whom] of follows) follow.get(who)!.push(whom);
    const [who, whom] = follows[follows.length - 1];
    film.add(
      `Following is one-way. ${who} follows ${whom}, so ${whom} goes in ${who}'s list. ${whom} does not follow ${who} back, so ${whom}'s list holds only ${follow.get(whom)!.join(", ")}.`,
      cells(
        follows.map(([a, b]) => `${a}-${b}`),
        { label: "who follows whom", tones: { [follows.length - 1]: "lit" } },
      ),
      dict(
        [...follow].map(([person, list]) => [person, list.join(", ")] as [string, string]),
        { label: "who each person follows", tones: { [who]: "lit", [whom]: "cool" } },
      ),
    );

    const timed = new Map<string, string[]>();
    for (const [a, b, mins] of roads) {
      if (!timed.has(a)) timed.set(a, []);
      if (!timed.has(b)) timed.set(b, []);
      timed.get(a)!.push(`${b} ${mins}`);
      timed.get(b)!.push(`${a} ${mins}`);
    }
    film.add(
      "Weighted edges keep a number with each neighbor. Here it is the minutes each road takes, so every list holds pairs: a town and a time.",
      cells(
        roads.map(([a, b, mins]) => `${a}-${b} ${mins}`),
        { label: "roads with minutes" },
      ),
      dict(
        [...timed].map(([town, list]) => [town, list.join(", ")] as [string, string]),
        { label: "neighbors and minutes", tones: { Ash: "lit" } },
      ),
    );

    const rows = [
      ["a", "b", "c", "d"],
      ["e", "f", "g", "h"],
      ["i", "j", "k", "l"],
    ];
    const touching = (r: number, c: number) =>
      [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ].filter(([nr, nc]) => nr >= 0 && nr < rows.length && nc >= 0 && nc < rows[0].length);
    const showCell = (r: number, c: number, note: string) => {
      const nbrs = touching(r, c);
      const tones: Record<string, Tone> = { [`${r},${c}`]: "lit" };
      for (const [nr, nc] of nbrs) tones[`${nr},${nc}`] = "cool";
      film.add(
        note.replace("CELL", rows[r][c]).replace("COUNT", String(nbrs.length)),
        grid(rows, { label: "a grid of cells", tones }),
        text(`neighbors of ${rows[r][c]}`, nbrs.map(([nr, nc]) => rows[nr][nc]).join(", "), "cool"),
      );
    };
    showCell(1, 1, "A grid is a graph too. Each cell is a node, and its neighbors are the cells touching it: above, below, left and right. Cell CELL has COUNT.");
    showCell(0, 0, "A cell on the edge has fewer neighbors. The corner cell CELL touches only COUNT cells, so its list is shorter.");
    return film.frames;
  },
};

/** Data structures added for the side tables: linked-lists, trees, binary-search-trees, tries, graphs. */
export const structuresMore: Primer[] = [linkedLists, trees, binarySearchTrees, tries, graphs];
