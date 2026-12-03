import { Film, cells, chain, dict, grid, layoutTree, text, tree } from "@/lib/viz";
import type { Tone } from "@/lib/viz";
import type { Primer } from "./types";

const pointerRewiring: Primer = {
  id: "pointer-rewiring",
  title: "Rewiring a Linked List",
  group: "techniques",
  pattern: "linkedlist",
  gist: "Changing a linked list in place means redirecting its next links in a safe order, so no node is lost and the first node needs no special case.",
  body: `A linked list is a row of nodes. Each node holds a value and a link, \`next\`, to the node after it. Changing the list means changing those links. Nothing is copied or shifted, so once you are standing at the right node, an insert or a removal costs \`O(1)\`.

The danger is losing part of the list. A node that nothing links to any more is gone for good. Four habits keep you safe.

- **Save the next node first.** Before you overwrite \`node.next\`, keep its old value in a variable. Otherwise everything after it drops away.
- **Stand on the node before.** To insert after a node or unhook one, you change the link of the node in front. So stop on that node, not on the target.
- **Put a dummy node in front.** A spare node placed before the head, also called a sentinel, gives the first real node a node before it too. Then the head needs no special case, and the answer is \`dummy.next\`.
- **Use two walkers.** Two variables move along the same list, one faster than the other or a fixed number of nodes ahead. When the leader reaches the end, where the follower stands tells you something about the list.

Draw the boxes and arrows on paper and change one arrow at a time. Most linked-list bugs show up as a missing arrow in the drawing.`,
  snippets: [
    {
      caption: "Insert a car after the coal car",
      code: `class Car:
    def __init__(self, name, nxt=None):
        self.name, self.next = name, nxt

train = Car("engine", Car("coal", Car("guard")))
coal = train.next
coal.next = Car("mail", coal.next)  # new car keeps the old link

car = train
while car:                          # walk the train front to back
    print(car.name, end=" ")
    car = car.next
# engine coal mail guard`,
    },
    {
      caption: "Unhook a car, with a dummy in front",
      code: `class Car:
    def __init__(self, name, nxt=None):
        self.name, self.next = name, nxt
def unhook(first, name):
    dummy = Car("dummy", first)     # a car before the first car
    before = dummy
    while before.next and before.next.name != name:
        before = before.next        # stop on the car in front
    if before.next:
        before.next = before.next.next     # link past it
    return dummy.next               # may be a new first car

train = unhook(Car("engine", Car("coal", Car("guard"))), "engine")
print(train.name, train.next.name)  # coal guard`,
    },
    {
      caption: "Two walkers k cars apart",
      code: `class Car:
    def __init__(self, name, nxt=None):
        self.name, self.next = name, nxt

train = None
for name in ["guard", "mail", "coal", "tender", "engine"]:
    train = Car(name, train)        # build from the back

lead = follow = train
for _ in range(2):                  # k = 2: lead starts 2 ahead
    lead = lead.next
while lead:                         # move both until lead runs out
    lead, follow = lead.next, follow.next
print(follow.name)                  # mail, 2nd from the end`,
    },
  ],
  pitfalls: [
    "Overwriting `node.next` before saving it. The rest of the list was reachable only through that link, so it is lost. Save it in a variable first, then rewire.",
    "Walking onto the node you want to remove. Links only point forward, so from there you cannot reach the node in front of it. Stop one node early.",
    "Handling the head as a special case by hand and getting one branch wrong. A dummy node in front makes the first node like every other one.",
    "Following a link without checking it. `node.next.next` raises `AttributeError` when `node.next` is `None`. Test the link before you step through it.",
  ],
  links: [
    { label: "Python tutorial: Classes", href: "https://docs.python.org/3/tutorial/classes.html" },
    { label: "Wikipedia: Linked list", href: "https://en.wikipedia.org/wiki/Linked_list" },
    { label: "Wikipedia: Sentinel nodes in linked lists", href: "https://en.wikipedia.org/wiki/Linked_list#Sentinel_nodes" },
  ],
  film: () => {
    const film = new Film();
    const label = "the train, front to back";
    film.add(
      "A train as a linked list. Each car holds a link to the car behind it, and the last car links to nothing. Only the first car is held in a variable. Every other car is reached by following links.",
      chain(["engine", "coal", "guard"], { label }),
    );
    film.add(
      "To add a mail car after the coal car, stand on coal. Coal's link is the only way to reach the guard, so save it before changing anything.",
      chain(["engine", "coal", "guard"], { label, pointers: { at: 1 }, tones: { 1: "lit", 2: "cool" } }),
      text("saved", "guard", "cool"),
    );
    film.add(
      "Make the new mail car link to the saved guard. Nothing links to mail yet, so the train itself has not changed.",
      chain(["engine", "coal", "guard"], { label, pointers: { at: 1 }, tones: { 1: "lit", 2: "cool" } }),
      chain(["mail", "guard"], { label: "new car", tones: { 0: "lit", 1: "cool" } }),
    );
    film.add(
      "Now point coal at mail. The train runs engine, coal, mail, guard. Two links changed and no car moved.",
      chain(["engine", "coal", "mail", "guard"], { label, tones: { 1: "good", 2: "good" } }),
    );
    film.add(
      "To unhook coal, stand on the car in front of it, the engine. Point the engine's link past coal, straight at mail.",
      chain(["engine", "coal", "mail", "guard"], { label, pointers: { before: 0 }, tones: { 0: "lit", 1: "hot" } }),
    );
    film.add(
      "Nothing links to coal any more, so it has left the train.",
      chain(["engine", "mail", "guard"], { label, tones: { 0: "good", 1: "good" } }),
      text("unhooked", "coal", "dim"),
    );
    film.add(
      "Unhooking the engine is harder, because no car stands in front of it. Put a dummy car before the engine. Now every real car has one.",
      chain(["dummy", "engine", "mail", "guard"], { label, pointers: { before: 0 }, tones: { 0: "cool", 1: "hot" } }),
    );
    film.add(
      "Point the dummy past the engine. The first real car is whatever the dummy links to, which is now mail. The same code worked for the first car and for any other.",
      chain(["dummy", "mail", "guard"], { label, tones: { 0: "cool", 1: "good" } }),
      text("new first car", "mail", "good"),
    );
    const cars = ["engine", "tender", "coal", "mail", "guard"];
    const k = 2;
    const walkers = (follow: number, lead: number): Record<number, Tone> => {
      const tones: Record<number, Tone> = { [follow]: "lit" };
      if (lead < cars.length) tones[lead] = "cool";
      return tones;
    };
    film.add(
      "A new train. Which car is second from the end? Start two walkers at the front, then move the lead walker 2 cars ahead.",
      chain(cars, { label, pointers: { follow: 0, lead: k }, tones: walkers(0, k) }),
      text("gap", k),
    );
    film.add(
      "Move both walkers one car at a time. The gap between them stays 2 cars.",
      chain(cars, { label, pointers: { follow: 1, lead: k + 1 }, tones: walkers(1, k + 1) }),
      text("gap", k),
    );
    const end = cars.length - k;
    film.add(
      "The lead walker has run off the end. The follower is still 2 cars behind it, so it stands on the second car from the end: mail. One pass, and the cars were never counted.",
      chain(cars, { label, pointers: { follow: end, lead: cars.length }, tones: { [end]: "good" } }),
      text("2nd from the end", cars[end], "good"),
    );
    return film.frames;
  },
};

const treeTraversal: Primer = {
  id: "tree-traversal",
  title: "Tree Traversal",
  group: "techniques",
  pattern: "tree",
  gist: "Traversing a tree means visiting every node once, either down one branch at a time (depth-first) or one level at a time (breadth-first).",
  body: `A tree is made of nodes. Each node can have children, and every node except the top one, the **root**, has exactly one parent. Folders inside folders form a tree, and so does a company's org chart. Traversing it means visiting every node once. There are two orders.

**Depth-first** goes down one branch as far as it can, then comes back up and tries the next. Recursion fits it well. When you handle the node itself, compared with its children, gives three named orders: **preorder** handles it before its children, **postorder** after them, and **inorder** between the left child and the right child of a binary tree.

**Breadth-first**, also called level order, visits the root, then every node one step down, then every node two steps down. It keeps a queue of nodes waiting their turn. Use it when the node nearest the top matters.

Most tree answers have the same shape. A function asks each child for its answer, then combines those answers with what the node itself holds. A **leaf**, a node with no children, is the base case. The answers flow up from the leaves to the root, which is postorder.

Each node is visited once, so a traversal costs \`O(n)\`. Recursion keeps one waiting call for every level it has gone down, and a queue can hold a whole level at once.`,
  snippets: [
    {
      caption: "Count files: answers flow up",
      code: `home = {"notes.txt": None,               # None marks a file
        "photos": {"a.jpg": None, "b.jpg": None,
                   "old": {"c.jpg": None}},
        "empty": {}}

def count_files(folder):
    total = 0
    for inside in folder.values():
        if inside is None:
            total += 1                   # a file counts 1
        else:
            total += count_files(inside) # the child's answer
    return total
print(count_files(home))                 # 4`,
    },
    {
      caption: "Headcount under each manager",
      code: `reports = {"ceo": ["cto", "cfo"], "cto": ["dev", "ops"],
           "cfo": ["clerk"], "dev": [], "ops": [], "clerk": []}
headcount = {}

def count(person):
    total = 0
    for report in reports[person]:
        total += 1 + count(report)  # the report and their people
    headcount[person] = total       # after the children: postorder
    return total

count("ceo")
print(headcount)
# {'dev': 0, 'ops': 0, 'cto': 2, 'clerk': 0, 'cfo': 1, 'ceo': 5}`,
    },
    {
      caption: "Before, between and after",
      code: `def walk(node, pre, mid, post):
    if node is None:
        return
    value, left, right = node      # a node is (value, left, right)
    pre.append(value)              # before the children
    walk(left, pre, mid, post)
    mid.append(value)              # between them
    walk(right, pre, mid, post)
    post.append(value)             # after them

pre, mid, post = [], [], []
walk(("top", ("L", None, None), ("R", None, None)), pre, mid, post)
print(pre, mid, post)
# ['top', 'L', 'R'] ['L', 'top', 'R'] ['L', 'R', 'top']`,
    },
    {
      caption: "Breadth-first: nearest the top wins",
      code: `from collections import deque

reports = {"ceo": ["ana", "bo"], "ana": ["cy"], "cy": ["fay"],
           "bo": [], "fay": []}
paris = {"bo", "fay"}                 # who works in Paris

queue = deque(["ceo"])
while queue:
    person = queue.popleft()          # first in line goes next
    if person in paris:
        print(person)                 # bo, the most senior
        break
    queue.extend(reports[person])     # their reports join the line`,
    },
  ],
  pitfalls: [
    "Not handling the empty case first. A recursive tree function has to deal with a missing child (`None`) or a leaf before it reaches for `node.left` or a child's answer.",
    "Calling the function on each child and throwing the results away. The combine step is the point: add, compare or join what the children returned.",
    "Using `list.pop(0)` as the breadth-first queue. It shifts every other item each time. `collections.deque` has a fast `popleft()`.",
    "Forgetting the recursion limit. A tree that is really one long chain can go past Python's limit of about 1000 calls. A loop with your own stack has no such limit.",
  ],
  links: [
    { label: "Python reference: collections.deque", href: "https://docs.python.org/3/library/collections.html#collections.deque" },
    { label: "Python reference: os.walk", href: "https://docs.python.org/3/library/os.html#os.walk" },
    { label: "Wikipedia: Tree traversal", href: "https://en.wikipedia.org/wiki/Tree_traversal" },
  ],
  film: () => {
    const film = new Film();
    const chart = ["ceo", "cto", "cfo", "dev", "ops", "clerk"];
    const spots = layoutTree(chart);
    const children = (i: number) => spots.filter((spot) => spot.parent === i).map((spot) => spot.index);
    const label = "org chart";

    // Depth-first, answering each node after its children (postorder).
    const answer: Record<number, number> = {};
    const steps: { node: number; waiting: number[] }[] = [];
    const visit = (i: number, waiting: number[]) => {
      for (const child of children(i)) visit(child, [...waiting, i]);
      answer[i] = children(i).reduce((sum, child) => sum + 1 + answer[child], 0);
      steps.push({ node: i, waiting });
    };
    visit(0, []);

    const headcount = (upTo: number) => dict(steps.slice(0, upTo + 1).map((step) => [chart[step.node], answer[step.node]] as [string, number]), { label: "people under them", tones: { [chart[steps[upTo].node]]: "good" } });
    film.add(
      "An org chart is a tree. How many people work under each person? Each person's answer will be built from the answers their direct reports give back.",
      tree(chart, { label }),
      dict([], { label: "people under them" }),
    );
    const named = (i: number) => chart[i][0].toUpperCase() + chart[i].slice(1);
    const notes = (i: number, first: boolean) => {
      const kids = children(i);
      if (kids.length === 0 && first)
        return `Depth-first goes down the first branch as far as it can, to ${chart[i]}. ${named(i)} has no reports, so the answer is 0. A node with no children is the base case: it answers without asking anyone.`;
      if (kids.length === 0) return `${named(i)} has no reports either, so the answer is 0.`;
      const sum = kids.map((child) => `1 + ${answer[child]}`).join(" + ");
      const heard = kids.length === 1 ? `${named(i)}'s one report has answered` : `Both of ${chart[i]}'s reports have answered`;
      return `${heard}. Each report counts 1, plus the people under them: ${sum} = ${answer[i]}. The blue nodes above are still waiting.`;
    };
    steps.forEach((step, n) => {
      const tones: Record<number, Tone> = {};
      for (const done of steps.slice(0, n)) tones[done.node] = "dim";
      for (const up of step.waiting) tones[up] = "cool";
      tones[step.node] = "good";
      let note = notes(step.node, n === 0);
      if (step.waiting.length === 0) note = note.replace(" The blue nodes above are still waiting.", " Nobody is left waiting.");
      film.add(note, tree(chart, { label, tones, pointers: { here: step.node } }), headcount(n));
    });
    film.add(
      "Every person waited for their reports, then combined the answers. Handling a node after its children is called postorder, and it is the shape most tree answers take.",
      tree(chart, { label, tones: { 0: "good" } }),
      headcount(steps.length - 1),
    );

    // Breadth-first: a queue, one level at a time.
    const queue = [0];
    const seen: number[] = [];
    const bfs = (note: string) =>
      film.add(
        note,
        tree(chart, { label, tones: { ...Object.fromEntries(seen.map((i) => [i, "dim" as Tone])), ...Object.fromEntries(queue.map((i) => [i, "cool" as Tone])) } }),
        cells(queue.map((i) => chart[i]), { label: "queue, front on the left" }),
        cells(seen.map((i) => chart[i]), { label: "visited, in order" }),
      );
    bfs("Breadth-first visits the same chart one level at a time. A queue holds who is next. It starts with the root.");
    const take = () => {
      const i = queue.shift()!;
      seen.push(i);
      queue.push(...children(i));
    };
    take();
    bfs("Take ceo from the front of the queue. Their reports, cto and cfo, join the back.");
    while (queue.length) take();
    bfs("Keep taking from the front. Everyone one level down was visited before anyone two levels down, because the queue serves them in the order they arrived.");
    return film.frames;
  },
};

const matrixTraversal: Primer = {
  id: "matrix-traversal",
  title: "Matrix Traversal",
  group: "techniques",
  pattern: "matrix",
  gist: "Matrix traversal means moving through a grid in a planned order: row by row, column by column, or one step at a time in a chosen direction.",
  body: `A matrix is a grid stored as a list of rows, so \`grid[r][c]\` is row \`r\`, column \`c\`. Most grid questions come down to visiting the cells in the right order. A few moves cover most of them.

- **Row by row**, called row-major order. The outer loop runs over rows and the inner loop over columns. This is the order the data is stored in.
- **Column by column**, called column-major order. Swap the loops, so the outer one runs over columns. Use it for anything per column, such as column totals.
- **Direction steps.** Store each move as a \`(row change, column change)\` pair: up \`(-1, 0)\`, down \`(1, 0)\`, left \`(0, -1)\`, right \`(0, 1)\`. Adding a pair to a position moves one cell. Before using the new position, check that it is still inside the grid: \`0 <= r < rows and 0 <= c < cols\`.
- **Rings.** The border is the outer ring. A cell's ring is its distance to the nearest edge: \`min(r, c, rows - 1 - r, cols - 1 - c)\`.
- **Transpose.** Transposing swaps rows with columns, so \`t[c][r]\` is \`grid[r][c]\`. A timetable with a row per day becomes one with a row per class period. \`zip(*grid)\` does it in one line.

Each cell is visited once, so a traversal costs \`O(rows * cols)\`. Before writing the loops, decide which index should change fastest.`,
  snippets: [
    {
      caption: "Column totals of a seating chart",
      code: `seats = [[1, 0, 1, 1],        # 1 taken, 0 empty; a list per row
         [1, 1, 0, 1],
         [0, 1, 0, 1]]
rows, cols = len(seats), len(seats[0])

totals = []
for c in range(cols):            # outer loop: columns
    taken = 0
    for r in range(rows):        # inner loop: down one column
        taken += seats[r][c]
    totals.append(taken)
print(totals)                    # [2, 2, 1, 3]
print([sum(col) for col in zip(*seats)])    # [2, 2, 1, 3]`,
    },
    {
      caption: "A robot follows moves to the edge",
      code: `rows, cols = 3, 5
steps = {"U": (-1, 0), "D": (1, 0), "L": (0, -1), "R": (0, 1)}

r, c = 0, 0                          # the robot starts top left
for n, move in enumerate("DRRDDR"):
    dr, dc = steps[move]
    if not (0 <= r + dr < rows and 0 <= c + dc < cols):
        print("edge ahead, stopped after", n, "moves")
        break
    r, c = r + dr, c + dc
print(r, c)
# edge ahead, stopped after 4 moves
# 2 2`,
    },
    {
      caption: "Transpose a timetable",
      code: `week = [["math", "art", "gym"],      # a row per day: mon, tue
        ["bio", "math", "music"]]    # a column per class period
rows, cols = len(week), len(week[0])

periods = [[week[r][c] for r in range(rows)] for c in range(cols)]
print(periods[0])                    # ['math', 'bio']
print(periods[2])                    # ['gym', 'music']
print(week[1][2], periods[2][1])     # music music
print([list(p) for p in zip(*week)] == periods)   # True`,
    },
    {
      caption: "Which ring each cell is in",
      code: `rows, cols = 4, 5
for r in range(rows):           # distance to the nearest edge
    print([min(r, c, rows-1-r, cols-1-c) for c in range(cols)])
# [0, 0, 0, 0, 0]
# [0, 1, 1, 1, 0]
# [0, 1, 1, 1, 0]
# [0, 0, 0, 0, 0]`,
    },
  ],
  pitfalls: [
    "Mixing up rows and columns. `grid[r][c]` puts the row first. `len(grid)` counts rows and `len(grid[0])` counts columns, and the two differ unless the grid is square.",
    "Building a grid with `[[0] * cols] * rows`. Every row is then the same list, so changing one changes all. Write `[[0] * cols for _ in range(rows)]`.",
    "Stepping outside the grid without checking. A negative index raises no error in Python: `grid[-1]` quietly reads the last row. Check the bounds before you read.",
    "Forgetting that `zip(*grid)` hands back tuples, not lists. Wrap each one in `list()` before you change it.",
  ],
  links: [
    { label: "Python tutorial: Nested list comprehensions", href: "https://docs.python.org/3/tutorial/datastructures.html#nested-list-comprehensions" },
    { label: "Python reference: zip", href: "https://docs.python.org/3/library/functions.html#zip" },
    { label: "Wikipedia: Row- and column-major order", href: "https://en.wikipedia.org/wiki/Row-_and_column-major_order" },
  ],
  film: () => {
    const film = new Film();
    const seats = [
      [1, 0, 1, 1],
      [1, 1, 0, 1],
      [0, 1, 0, 1],
    ];
    const rows = seats.length;
    const cols = seats[0].length;
    const column = (c: number, t: Tone) => Object.fromEntries(Array.from({ length: rows }, (_, r) => [`${r},${c}`, t])) as Record<string, Tone>;
    const chartOf = (tones: Record<string, Tone>) => grid(seats, { label: "seating chart", rowLabels: [0, 1, 2], colLabels: [0, 1, 2, 3], tones });
    const totals = seats[0].map((_, c) => seats.reduce((sum, row) => sum + row[c], 0));
    film.add(
      "A seating chart with 3 rows and 4 columns: 1 is a taken seat, 0 an empty one. Row-major order reads it like a page, across each row and then down to the next.",
      chartOf(Object.fromEntries(Array.from({ length: cols }, (_, c) => [`0,${c}`, "lit" as Tone]))),
    );
    film.add(
      `Column-major order swaps the loops: down a whole column, then across to the next. That is the order for column totals. Column 0 holds ${totals[0]} taken seats.`,
      chartOf(column(0, "lit")),
      cells(totals.slice(0, 1), { label: "taken per column" }),
    );
    film.add(
      `Column 1 holds ${totals[1]}. The inner loop moves down the rows while the column stays fixed.`,
      chartOf({ ...column(0, "dim"), ...column(1, "lit") }),
      cells(totals.slice(0, 2), { label: "taken per column" }),
    );
    film.add(
      `Columns 2 and 3 hold ${totals[2]} and ${totals[3]}. Every seat was read once.`,
      chartOf({ ...column(0, "dim"), ...column(1, "dim"), ...column(2, "dim"), ...column(3, "dim") }),
      cells(totals, { label: "taken per column", tones: { 0: "good", 1: "good", 2: "good", 3: "good" } }),
    );

    // A robot on a floor follows a string of moves and stops before it would leave the grid.
    const floor = Array.from({ length: 3 }, () => Array.from({ length: 5 }, () => "."));
    const fr = floor.length;
    const fc = floor[0].length;
    const steps: Record<string, [number, number]> = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };
    const moves = [..."DRRDDR"];
    const path: [number, number][] = [[0, 0]];
    for (const move of moves) {
      const [pr, pc] = path[path.length - 1];
      const [nr, nc] = [pr + steps[move][0], pc + steps[move][1]];
      if (nr < 0 || nr >= fr || nc < 0 || nc >= fc) break;
      path.push([nr, nc]);
    }
    const used = path.length - 1;
    const where = (upTo: number) => {
      const tones: Record<string, Tone> = {};
      path.slice(0, upTo + 1).forEach(([pr, pc]) => (tones[`${pr},${pc}`] = "dim"));
      tones[`${path[upTo][0]},${path[upTo][1]}`] = "lit";
      return grid(floor, { label: "floor", rowLabels: [0, 1, 2], colLabels: [0, 1, 2, 3, 4], tones });
    };
    const plan = (done: number, next?: Tone) => {
      const tones: Record<number, Tone> = Object.fromEntries(Array.from({ length: done }, (_, i) => [i, "good" as Tone]));
      if (next && done < moves.length) tones[done] = next;
      return cells(moves, { label: "moves", index: true, tones });
    };
    film.add(
      "Direction steps turn letters into moves. U, D, L and R each stand for a row change and a column change. A robot starts in the top-left corner with a list of moves to follow.",
      where(0),
      plan(0, "lit"),
    );
    film.add(
      `Each move adds its step to the position. After D, R and R the robot is at row ${path[3][0]}, column ${path[3][1]}.`,
      where(3),
      plan(3, "lit"),
      text("position", `row ${path[3][0]}, column ${path[3][1]}`),
    );
    film.add(
      `Another D takes it to row ${path[used][0]}, the bottom row of the floor.`,
      where(used),
      plan(used, "lit"),
      text("position", `row ${path[used][0]}, column ${path[used][1]}`),
    );
    film.add(
      `The next move is D again, but row ${path[used][0] + 1} is outside the grid. The check comes before the step, so the robot stops where it is and the last moves are never used.`,
      where(used),
      plan(used, "hot"),
      text("stopped after", `${used} moves`, "good"),
    );

    const week = [
      ["math", "art", "gym"],
      ["bio", "math", "music"],
    ];
    const periods = week[0].map((_, pc) => week.map((row) => row[pc]));
    film.add(
      "Transposing swaps rows and columns. A timetable with one row per day becomes one with a row per class period. Monday's row becomes the first column.",
      grid(week, { label: "a row per day", rowLabels: ["mon", "tue"], colLabels: [1, 2, 3], tones: { "0,0": "lit", "0,1": "lit", "0,2": "lit" } }),
      grid(periods, { label: "a row per period", rowLabels: [1, 2, 3], colLabels: ["mon", "tue"], tones: { "0,0": "lit", "1,0": "lit", "2,0": "lit" } }),
    );
    film.add(
      "Every entry moves from row r, column c to row c, column r. Tuesday's third period, music, moves from row 1, column 2 to row 2, column 1.",
      grid(week, { label: "a row per day", rowLabels: ["mon", "tue"], colLabels: [1, 2, 3], tones: { "1,2": "good" } }),
      grid(periods, { label: "a row per period", rowLabels: [1, 2, 3], colLabels: ["mon", "tue"], tones: { "2,1": "good" } }),
    );
    return film.frames;
  },
};

const bitManipulation: Primer = {
  id: "bit-manipulation",
  title: "Bit Manipulation",
  group: "techniques",
  pattern: "bits",
  gist: "Bit manipulation treats a whole number as a row of on and off switches, and uses operators such as &, | and ^ to read or change them.",
  body: `Inside the computer a whole number is a row of bits, each 0 or 1. Read them as switches. Eight permission flags fit in one small number, and one operator reads or changes any of them. The Binary Numbers page explains how bits make a number.

Python's bit operators work on every position at once:

- \`a & b\` (and) keeps a 1 only where both have a 1.
- \`a | b\` (or) keeps a 1 where either has one.
- \`a ^ b\` (exclusive or, XOR) keeps a 1 where the two differ.
- \`~a\` flips every bit. \`x << k\` and \`x >> k\` slide the bits left or right, which multiplies or divides by 2 to the power \`k\`.

A **mask** is a number with 1s only at the bits you care about. \`1 << i\` is the mask for bit \`i\`. Test that bit with \`x & mask\`, set it with \`x | mask\`, clear it with \`x & ~mask\`, and flip it with \`x ^ mask\`.

Two tricks come up often. \`x & (x - 1)\` switches off the lowest 1 bit, so it is 0 exactly when \`x\` has a single 1, which means \`x\` is a power of two. \`x & -x\` keeps only the lowest 1 bit.

XOR with a mask toggles the switches in the mask, and three XORs in a row can swap two variables without a spare. Each operation is a single step, \`O(1)\`.`,
  snippets: [
    {
      caption: "Permission flags with masks",
      code: `READ, WRITE, SHARE = 1 << 0, 1 << 1, 1 << 2    # 1, 2, 4

perms = READ | SHARE               # 0b101
print(bool(perms & WRITE))         # False: test a bit
perms |= WRITE                     # set it
print(bin(perms))                  # 0b111
perms &= ~SHARE                    # clear it
print(bin(perms))                  # 0b11
perms ^= READ                      # flip it
print(bin(perms), perms)           # 0b10 2`,
    },
    {
      caption: "The lowest switch that is on",
      code: `lights = 0b0110100                # switch 0 is the rightmost bit
low = lights & -lights
print(bin(low))                    # 0b100: only the lowest 1
print(low.bit_length() - 1)        # 2: its position
print(bin(lights & (lights - 1)))  # 0b110000: it is switched off

print((16 & 15) == 0)              # True: 16 is a power of two
print((24 & 23) == 0)              # False: 24 is not`,
    },
    {
      caption: "XOR: swap and toggle",
      code: `a, b = 12, 5
a ^= b                      # swap with no spare variable
b ^= a
a ^= b
print(a, b)                 # 5 12

lamp = 0
for press in range(3):
    lamp ^= 1               # toggle: on, off, on
print(lamp)                 # 1`,
    },
    {
      caption: "Shifts multiply and divide by 2",
      code: `print(5 << 3, 5 * 2 ** 3)      # 40 40
print(40 >> 2, 40 // 4)        # 10 10
print(-7 >> 1, -7 // 2)        # -4 -4: rounds down, like //`,
    },
  ],
  pitfalls: [
    "Mixing up `&` with `and`, or `|` with `or`. The words treat the whole number as true or false. The symbols work bit by bit.",
    "Clearing a bit with `x ^ mask`. That flips it, so a bit that was already off turns on. To force a bit off, use `x & ~mask`.",
    "Expecting `~x` to give a small positive number. Python integers have no fixed width, so `~5` is `-6`. Mask the result, as in `~x & 0xFF`, to keep 8 bits.",
    "Reading `bin()` from the wrong end. Bit 0 is the rightmost digit, and leading zeros are dropped: `bin(4)` is `'0b100'`.",
  ],
  links: [
    { label: "Python reference: Bitwise operations", href: "https://docs.python.org/3/library/stdtypes.html#bitwise-operations-on-integer-types" },
    { label: "Python reference: enum.Flag", href: "https://docs.python.org/3/library/enum.html#enum.Flag" },
    { label: "Wikipedia: Bitwise operation", href: "https://en.wikipedia.org/wiki/Bitwise_operation" },
  ],
  film: () => {
    const film = new Film();
    const width = 8;
    const bitsOf = (n: number) => (n & 0xff).toString(2).padStart(width, "0").split("");
    // Bit i is drawn at position width - 1 - i, so bit 0 sits on the right.
    const at = (bit: number) => width - 1 - bit;
    const row = (label: string, n: number, lit: number[] = [], t: Tone = "lit") =>
      cells(bitsOf(n), { label, tones: Object.fromEntries(lit.map((bit) => [at(bit), t])) as Record<number, Tone> });
    const ones = (n: number) => Array.from({ length: width }, (_, bit) => bit).filter((bit) => (n >> bit) & 1);
    let x = 108;
    film.add(
      `Eight light switches stored as one number. Each bit is a switch: 1 is on, 0 is off. Bit 0 is on the right. This row of switches is the number ${x}.`,
      cells(bitsOf(x), { label: "lights", pointers: { "bit 0": at(0), "bit 7": at(7) } }),
      text("lights", x),
    );
    film.add(
      "Is switch 2 on? Build a mask with a 1 only there: 1 shifted left 2 places. AND keeps a 1 only where both rows have one. The result is not 0, so switch 2 is on.",
      row("lights", x, [2]),
      row("mask: 1 << 2", 1 << 2, [2]),
      row("lights & mask", x & (1 << 2), [2], "good"),
    );
    const before = x;
    x |= 1 << 4;
    film.add(
      `To turn switch 4 on, OR with its mask. Every other switch keeps its state. The number goes from ${before} to ${x}.`,
      row("lights", before, [4]),
      row("mask: 1 << 4", 1 << 4, [4]),
      row("lights | mask", x, [4], "good"),
    );
    const prev = x;
    x &= ~(1 << 3);
    film.add(
      "To turn switch 3 off, AND with the mask flipped, which has a 0 at switch 3 and a 1 everywhere else. The other switches pass through untouched.",
      row("lights", prev, [3]),
      row("~mask", ~(1 << 3), [3], "hot"),
      row("lights & ~mask", x, [3], "good"),
    );
    film.add(
      "XOR with a mask flips one switch. Switch 0 was off, so it comes on.",
      row("lights", x, [0]),
      row("mask: 1 << 0", 1, [0]),
      row("lights ^ mask", x ^ 1, [0], "good"),
    );
    film.add(
      "XOR with the same mask again flips switch 0 back off. A toggle button works this way.",
      row("lights", x ^ 1, [0]),
      row("mask: 1 << 0", 1, [0]),
      row("lights ^ mask", x, [0], "good"),
    );
    const low = Math.min(...ones(x));
    film.add(
      `Call the number x. Subtracting 1 turns off the lowest switch that is on, switch ${low}, and turns on every switch below it. AND with x keeps none of those, so only that lowest 1 is lost.`,
      row("x", x, [low]),
      row("x - 1", x - 1, Array.from({ length: low + 1 }, (_, bit) => bit), "cool"),
      row("x & (x - 1)", x & (x - 1), [low], "good"),
      text("x", `${x} becomes ${x & (x - 1)}`),
    );
    film.add(
      `Negative x, stored the way the computer stores negatives, matches x only at that lowest 1. So x AND negative x keeps switch ${low} alone, worth ${x & -x}.`,
      row("x", x, [low]),
      row("-x", -x, [low], "cool"),
      row("x & -x", x & -x, [low], "good"),
    );
    film.add(
      `Shifting left one place moves every switch up one position, which doubles the number: ${x} becomes ${x << 1}. Shifting right moves them down and halves it, dropping the rightmost bit.`,
      row("x", x, ones(x), "lit"),
      row("x << 1", x << 1, ones(x << 1), "good"),
      text("x >> 1", x >> 1),
    );
    return film.frames;
  },
};

const unionFind: Primer = {
  id: "union-find",
  title: "Union-Find",
  group: "techniques",
  pattern: "unionfind",
  gist: "Union-find sorts items into groups that merge over time, and can say whether two items are in the same group in close to a single step.",
  body: `Some questions are about groups that keep merging. Friendships are added one at a time, and between them someone asks: are ana and eli in the same friend group yet? Searching every friendship after each new one would be slow. Union-find, also called a disjoint-set structure, keeps the answer ready.

Every item stores a **parent**, another item in its group. Following parents upward always ends at an item that is its own parent. That item is the **root**, and it serves as the name of the whole group. At the start each item is alone and is its own root.

- \`find(x)\` follows parents from \`x\` up to the root. Two items are in the same group exactly when they have the same root.
- \`union(a, b)\` finds both roots. If they differ, it points one root at the other, which merges the two groups.

Two habits keep the chains of parents short. **Path compression**: once \`find\` reaches the root, point every item it passed straight at the root, so the next walk takes one step. **Union by size**: hang the smaller group under the root of the larger one, so fewer items end up far from their root.

With both habits, each operation costs so little that it is treated as \`O(1)\` in practice. The structure only merges. It cannot split a group again.

Look for it when links arrive over time and the questions are "are these two connected?" and "join these two".`,
  snippets: [
    {
      caption: "Same group yet? Asked as friends join",
      code: `parent = {}
def find(x):
    parent.setdefault(x, x)            # someone new starts alone
    while parent[x] != x:
        x = parent[x]                  # follow parents to the root
    return x
for a, b in [("ana", "bo"), ("cy", "dee"), ("bo", "cy")]:
    parent[find(a)] = find(b)          # union: root under root
    print(a, b, find("ana") == find("dee"))
# ana bo False
# cy dee False
# bo cy True`,
    },
    {
      caption: "Path compression and union by size",
      code: `parent, size = list(range(5)), [1] * 5     # people 0 to 4
def find(x):
    if parent[x] != x:
        parent[x] = find(parent[x])  # point straight at the root
    return parent[x]
def union(a, b):
    big, small = sorted([find(a), find(b)], key=lambda r: -size[r])
    if big != small:
        parent[small] = big          # smaller group under larger
        size[big] += size[small]
for a, b in [(0, 1), (2, 3), (1, 3)]:
    union(a, b)
print(parent)            # [0, 0, 0, 2, 4]: 3 is two steps from 0
print(find(3), parent)   # 0 [0, 0, 0, 0, 4]: now it is one step`,
    },
  ],
  pitfalls: [
    "Comparing parents instead of roots. Two items can have different parents and still share a group. Always compare `find(a)` with `find(b)`.",
    "Linking the items in `union` instead of their roots. Setting `parent[a] = b` can cut `a` off from the rest of its old group. Point root at root.",
    "Leaving out both path compression and union by size. Chains can then grow as long as the number of items, and every `find` walks all of it: `O(n)`.",
    "Reaching for it when groups can split. Union-find only merges. If friendships can also end, it cannot undo a union.",
  ],
  links: [
    { label: "Python reference: dict.setdefault", href: "https://docs.python.org/3/library/stdtypes.html#dict.setdefault" },
    { label: "Wikipedia: Disjoint-set data structure", href: "https://en.wikipedia.org/wiki/Disjoint-set_data_structure" },
  ],
  film: () => {
    const film = new Film();
    const people = ["ana", "bo", "cy", "dee", "eli", "fay"];
    const parent = people.map((_, i) => i);
    const size = people.map(() => 1);
    const rootOf = (x: number): number => (parent[x] === x ? x : rootOf(parent[x]));
    const pathOf = (x: number): number[] => (parent[x] === x ? [x] : [x, ...pathOf(parent[x])]);
    const show = (note: string, tones: Record<number, Tone>, ...extra: ReturnType<typeof text>[]) =>
      film.add(note, cells(people, { label: "people", index: true }), cells(parent, { label: "parent of each person", index: true, tones }), ...extra);
    const union = (a: number, b: number) => {
      let big = rootOf(a);
      let small = rootOf(b);
      if (size[small] > size[big]) [big, small] = [small, big];
      parent[small] = big;
      size[big] += size[small];
      return { big, small };
    };

    show("Six people, numbered 0 to 5. Each box holds that person's parent. At the start everyone is their own parent, so everyone is the root of a group of one.", {});
    let joined = union(0, 1);
    show(`Ana and bo become friends. Both are roots of groups of one, so point one root at the other: bo's parent becomes ${joined.big}.`, { [joined.small]: "good" });
    joined = union(2, 3);
    show(`Cy and dee become friends. Dee's parent becomes ${joined.big}.`, { [joined.small]: "good" });
    show(
      `Are bo and dee in the same group? Follow the parents up. Bo leads to root ${rootOf(1)} and dee leads to root ${rootOf(3)}. Different roots, so not yet.`,
      { 1: "lit", 3: "lit", [rootOf(1)]: "cool", [rootOf(3)]: "cool" },
      text("same group?", "no", "hot"),
    );
    joined = union(4, 2);
    show(
      `Eli becomes friends with cy. Cy's group has 2 people and eli is alone, so the smaller group goes under the larger one: eli's parent becomes ${joined.big}.`,
      { [joined.small]: "good" },
    );
    joined = union(1, 3);
    show(
      `Bo and dee become friends. Their roots are 0 and 2. Group 2 has 3 people and group 0 has 2, so root 0 goes under root 2. Bo is now two steps from the root.`,
      { [joined.small]: "good", 1: "cool" },
    );
    const walk = pathOf(1);
    show(
      `Same question again: are bo and dee in the same group? Bo leads to ${walk.slice(1).join(", then ")}. Dee leads to ${rootOf(3)}. Same root, so yes.`,
      { ...Object.fromEntries(walk.map((i) => [i, "lit" as Tone])), 3: "lit" },
      text("same group?", "yes", "good"),
    );
    for (const i of walk) parent[i] = rootOf(i);
    show(
      `On the way back, find pointed bo straight at the root. This is path compression: next time, bo is one step away.`,
      { 1: "good" },
      text("same group?", "yes", "good"),
    );
    show(
      `Fay never made a friend, so fay is still a group of one. Fay's root is 5 and everyone else's is ${rootOf(0)}, so fay is in no one else's group.`,
      { 5: "cool" },
      text("fay and ana?", "no", "hot"),
    );
    return film.frames;
  },
};

const topologicalSort: Primer = {
  id: "topological-sort",
  title: "Topological Sort",
  group: "techniques",
  pattern: "toposort",
  gist: "A topological sort puts tasks in an order that respects every rule of the form this before that, such as socks before shoes.",
  body: `Some tasks have to wait for others. Socks go on before shoes, and a shirt before a jacket. A topological sort lists every task so that each one comes after everything it depends on. Often more than one order is correct, and any of them will do.

Think of each rule as an arrow from the task that comes first to the task that waits for it. Arrows with a direction make a directed graph. The usual method, called Kahn's algorithm, works like this:

- For each task, count how many tasks it is still waiting on. This count is called its in-degree.
- Every task with a count of 0 is ready. Put the ready tasks in a queue.
- Take a ready task and add it to the order. Then release the tasks that were waiting on it: subtract 1 from each of their counts. A task whose count reaches 0 is now ready and joins the queue.
- Repeat until the queue is empty.

Each task and each rule is handled once, so the cost is \`O(tasks + rules)\`.
Look for it when a question hands you pairs of "this needs that first": build steps, recipe steps, software packages that need other packages installed.`,
  snippets: [
    {
      caption: "Count what each item waits on",
      code: `rules = [("socks", "shoes"), ("pants", "shoes"), ("shirt", "tie"),
         ("shirt", "jacket"), ("tie", "jacket")]   # (first, later)

waiting, then = {}, {}
for first, later in rules:
    for item in (first, later):
        waiting.setdefault(item, 0)    # every item gets a count
        then.setdefault(item, [])
    waiting[later] += 1        # later waits on one more item
    then[first].append(later)  # finishing first releases later
print(waiting["shoes"], waiting["jacket"])    # 2 2
print(waiting["socks"], then["shirt"])   # 0 ['tie', 'jacket']`,
    },
    {
      caption: "Take what is ready, release the rest",
      code: `then = {"socks": ["shoes"], "pants": ["shoes"], "shoes": [],
        "shirt": ["tie", "jacket"], "tie": ["jacket"], "jacket": []}
waiting = {"socks": 0, "pants": 0, "shoes": 2,
           "shirt": 0, "tie": 1, "jacket": 2}
ready = [item for item in then if waiting[item] == 0]
order = []
while ready:
    item = ready.pop(0)              # take any ready item
    order.append(item)
    for later in then[item]:
        waiting[later] -= 1          # one less thing to wait on
        if waiting[later] == 0:
            ready.append(later)      # nothing left: it is ready
print(*order)            # socks pants shirt shoes tie jacket`,
    },
    {
      caption: "Python's graphlib does it for you",
      code: `from graphlib import TopologicalSorter

needs = {"shoes": {"socks", "pants"}, "tie": {"shirt"},
         "jacket": {"shirt", "tie"}}     # item: what it needs first
order = list(TopologicalSorter(needs).static_order())
print(len(order))                                   # 6
print(order.index("socks") < order.index("shoes"))  # True
print(order.index("tie") < order.index("jacket"))   # True`,
    },
  ],
  pitfalls: [
    "Pointing the arrows the wrong way. If shoes need socks, the count for shoes goes up, and finishing socks releases shoes. Reversed arrows produce the order backwards.",
    "Leaving out tasks that appear in no rule. A task that waits on nothing and that nothing waits on still belongs in the order. Start the counts from the full list of tasks.",
    "Scanning every count after each step to find the next ready task. That is `O(n^2)`. Keep a queue, and add a task the moment its count reaches 0.",
    "Expecting one right answer. Several orders are usually valid. If a particular one is wanted, such as alphabetical among the ready tasks, keep the ready tasks in a heap.",
  ],
  links: [
    { label: "Python reference: graphlib", href: "https://docs.python.org/3/library/graphlib.html" },
    { label: "Wikipedia: Topological sorting", href: "https://en.wikipedia.org/wiki/Topological_sorting" },
  ],
  film: () => {
    const film = new Film();
    const then: Record<string, string[]> = {
      socks: ["shoes"],
      pants: ["shoes"],
      shoes: [],
      shirt: ["tie", "jacket"],
      tie: ["jacket"],
      jacket: [],
    };
    const items = Object.keys(then);
    const waiting: Record<string, number> = Object.fromEntries(items.map((item) => [item, 0]));
    for (const item of items) for (const later of then[item]) waiting[later]++;
    const ready: string[] = [];
    const order: string[] = [];
    const frame = (note: string, tones: Record<string, Tone>) =>
      film.add(
        note,
        dict(
          items.map((item) => [item, waiting[item]] as [string, number]),
          { label: "still waiting on", tones: { ...Object.fromEntries(order.map((item) => [item, "dim" as Tone])), ...tones } },
        ),
        cells(ready, { label: "ready, front on the left" }),
        cells(order, { label: "order so far", tones: order.length ? { [order.length - 1]: "good" } : {} }),
      );
    frame(
      "Getting dressed. Shoes need socks and pants first. A tie needs a shirt. A jacket needs the shirt and the tie. Each count is how many items that item is still waiting on.",
      {},
    );
    for (const item of items) if (waiting[item] === 0) ready.push(item);
    frame("The socks, the pants and the shirt wait on nothing, so they are ready. They go into the queue.", Object.fromEntries(ready.map((item) => [item, "good" as Tone])));
    // The counts and the queue are worked out below; these notes describe each step.
    const notes: Record<string, string> = {
      socks: "Put on the socks, the front of the queue. The shoes were waiting on them, so the shoes now wait on one item fewer.",
      pants: "Put on the pants. The shoes were waiting on them too, so their count reaches 0. The shoes are ready and join the back of the queue.",
      shirt: "Put on the shirt. The tie's count reaches 0, so the tie joins the queue. The jacket now waits on one item fewer.",
      shoes: "Put on the shoes. Nothing was waiting on them, so no count changes.",
      tie: "Put on the tie. The jacket's count reaches 0, so the jacket joins the queue.",
      jacket: "Put on the jacket. Nothing was waiting on it, and the queue is empty.",
    };
    while (ready.length) {
      const item = ready.shift()!;
      order.push(item);
      const tones: Record<string, Tone> = { [item]: "lit" };
      for (const later of then[item]) {
        waiting[later]--;
        tones[later] = "cool";
        if (waiting[later] === 0) {
          ready.push(later);
          tones[later] = "good";
        }
      }
      frame(notes[item], tones);
    }
    frame(
      "Every item is on, and each one came after everything it needed. Other orders work too, such as the shirt first. A topological sort finds one valid order, not the only one.",
      {},
    );
    return film.frames;
  },
};

const shortestPaths: Primer = {
  id: "shortest-paths",
  title: "Shortest Paths",
  group: "techniques",
  pattern: "shortestpath",
  gist: "Dijkstra's algorithm finds the cheapest route when each link has its own cost, by always settling the cheapest place not yet settled.",
  body: `Breadth-first search finds the route with the fewest steps. That is the cheapest route only when every step costs the same. On a road map the roads take different times, and three short roads can beat one long one. Dijkstra's algorithm handles that.

Keep a **best-known cost** for every place: 0 for the start and infinity for the rest. Then repeat two moves.

- **Settle** the unsettled place with the lowest best-known cost. Its cost is now final.
- **Relax** each road out of it: if going through this place is cheaper than the best known for the place at the other end, lower that cost.

A **heap** finds the cheapest unsettled place quickly. Push \`(cost, place)\` whenever a cost goes down, and pop the smallest. A place can be in the heap more than once. An entry for a place that is already settled is stale, so skip it. Once the destination is settled you can stop. The whole search costs \`O(E log V)\` for \`E\` roads and \`V\` places.

Why is a settled cost final? Any other way there has to leave through places that already cost at least as much, and driving another road never makes a trip cheaper. That is why every cost must be zero or more. A single negative cost can spoil a settled answer, and then other methods, such as Bellman-Ford, are needed.

Look for it when the links have weights, such as minutes, miles or prices, and the question asks for the cheapest or fastest way.`,
  snippets: [
    {
      caption: "Fastest drive between two towns",
      code: `import heapq
roads = {"Ash": [("Bay", 7), ("Cole", 2)], "Bay": [("Dale", 2)],
         "Cole": [("Bay", 3), ("Dale", 8)], "Dale": []}  # minutes
best = {"Ash": 0}                        # best-known cost so far
heap, town = [(0, "Ash")], None
while town != "Dale":                    # stop once Dale is settled
    cost, town = heapq.heappop(heap)     # cheapest not yet settled
    if cost > best[town]:
        continue                         # stale entry: skip it
    for nxt, minutes in roads[town]:
        if cost + minutes < best.get(nxt, float("inf")):
            best[nxt] = cost + minutes   # a cheaper way in
            heapq.heappush(heap, (best[nxt], nxt))
print(town, cost)                        # Dale 7, by Cole and Bay`,
    },
    {
      caption: "A heap hands back the cheapest",
      code: `import heapq

heap = []
heapq.heappush(heap, (7, "Bay"))
heapq.heappush(heap, (2, "Cole"))
heapq.heappush(heap, (10, "Dale"))
print(heapq.heappop(heap))         # (2, 'Cole'): lowest cost first
heapq.heappush(heap, (5, "Bay"))   # a cheaper way to Bay
print(heapq.heappop(heap))         # (5, 'Bay')
print(heap)        # [(7, 'Bay'), (10, 'Dale')]: (7, 'Bay') is stale`,
    },
  ],
  pitfalls: [
    "Using it with negative costs. A settled place is treated as final, and a negative road found later can undercut it. Every cost has to be zero or more.",
    "Treating a cost as final when it is pushed. A cheaper way in may still turn up. A place is settled only when it comes off the heap.",
    "Not skipping stale entries. A place can sit in the heap several times. When a popped cost is higher than the best known for that place, ignore it.",
    "Using breadth-first search on weighted roads. It finds the fewest roads, which is the cheapest route only when every road costs the same.",
  ],
  links: [
    { label: "Python reference: heapq", href: "https://docs.python.org/3/library/heapq.html" },
    { label: "Wikipedia: Dijkstra's algorithm", href: "https://en.wikipedia.org/wiki/Dijkstra%27s_algorithm" },
    { label: "Wikipedia: Shortest path problem", href: "https://en.wikipedia.org/wiki/Shortest_path_problem" },
  ],
  film: () => {
    const film = new Film();
    const roads: [string, string, number][] = [
      ["Ash", "Bay", 7],
      ["Ash", "Cole", 2],
      ["Cole", "Bay", 3],
      ["Cole", "Dale", 8],
      ["Cole", "Eden", 4],
      ["Bay", "Dale", 2],
      ["Eden", "Dale", 6],
    ];
    const towns = ["Ash", "Bay", "Cole", "Dale", "Eden"];
    const start = "Ash";
    const goal = "Dale";
    const best: Record<string, number> = Object.fromEntries(towns.map((town) => [town, Infinity]));
    best[start] = 0;
    const via: Record<string, string> = {};
    const settled = new Set<string>();
    const heap: [number, string][] = [[0, start]];
    const order = () => heap.sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));

    const frame = (note: string, from: string | null, costTones: Record<string, Tone> = {}, heapTones: Record<number, Tone> = {}) => {
      const roadTones: Record<string, Tone> = {};
      for (const [a, b] of roads) if (a === from) roadTones[`${a} to ${b}`] = "lit";
      const costs: Record<string, Tone> = Object.fromEntries([...settled].map((town) => [town, "good" as Tone]));
      film.add(
        note,
        dict(
          roads.map(([a, b, minutes]) => [`${a} to ${b}`, minutes] as [string, number]),
          { label: "road times in minutes", tones: roadTones },
        ),
        dict(
          towns.map((town) => [town, best[town] === Infinity ? "inf" : best[town]] as [string, string | number]),
          { label: "best-known time from Ash", tones: { ...costs, ...costTones } },
        ),
        cells(
          heap.map(([cost, town]) => `${cost} ${town}`),
          { label: "heap, cheapest first", tones: heapTones },
        ),
      );
    };

    frame("Road times in minutes between five towns, each listed in the direction of travel. What is the fastest drive from Ash to Dale?", null);
    frame("Every town's best-known time starts at infinity, except Ash at 0. The heap holds Ash at 0.", null, { [start]: "lit" }, { 0: "lit" });
    while (heap.length) {
      const [cost, town] = heap.shift()!;
      if (settled.has(town)) {
        frame(`Pop ${town} at ${cost}. ${town} was settled at ${best[town]} already, so this entry is stale: it was pushed before the cheaper way was found. Skip it.`, null, { [town]: "hot" });
        continue;
      }
      settled.add(town);
      if (town === goal) {
        const route = [goal];
        while (via[route[0]]) route.unshift(via[route[0]]);
        frame(`Pop ${town} at ${cost}. Dale is the destination and it is settled, so stop. Following each town back to the one it was reached from gives the route: ${route.join(", ")}.`, null, { [town]: "good" });
        break;
      }
      const notes: string[] = [];
      const changed: Record<string, Tone> = { [town]: "good" };
      for (const [a, b, minutes] of roads) {
        if (a !== town) continue;
        const old = best[b];
        if (cost + minutes < old) {
          best[b] = cost + minutes;
          via[b] = town;
          heap.push([best[b], b]);
          changed[b] = "cool";
          notes.push(`${b}: ${cost} + ${minutes} = ${best[b]}${old === Infinity ? "" : `, better than ${old}`}.`);
        } else {
          notes.push(`${b} would be ${cost} + ${minutes} = ${cost + minutes}, no better than ${old}, so it stays.`);
        }
      }
      order();
      frame(`Pop ${town} at ${cost}. Nothing in the heap is cheaper, so ${town} is settled. Through ${town}: ${notes.join(" ")}`, town, changed);
    }
    const bfsRoute = ["Ash", "Bay", "Dale"];
    const bfsTime = roads.filter(([a, b]) => (a === "Ash" && b === "Bay") || (a === "Bay" && b === "Dale")).reduce((sum, road) => sum + road[2], 0);
    frame(
      `Breadth-first search counts roads, not minutes. It could pick the two-road route ${bfsRoute.join(", ")}, which takes ${bfsTime} minutes. When costs differ, settle the cheapest place first.`,
      null,
      { [goal]: "good" },
    );
    return film.frames;
  },
};

const structureDesign: Primer = {
  id: "structure-design",
  title: "Designing a Data Structure",
  group: "techniques",
  pattern: "design",
  gist: "Designing a data structure means choosing what to store so that every operation asked for is fast, often by pairing two structures.",
  body: `Some interview questions ask you to build a class: a set that can also pick a random member, or a bank account that reports its balance. The hard part is less the code than choosing what to store.

Work through it in this order.

- **List the operations** and how fast each must be. Write them down: add in \`O(1)\`, remove in \`O(1)\`, pick at random in \`O(1)\`.
- **Check the built-ins** against that list. A dictionary finds by key in \`O(1)\` but has no positions. A list reaches any position in \`O(1)\`, but finding a value means a search, and removing from the middle shifts everything after it.
- **Pair two structures** when no single one does it all, so each covers the other's weak spot. A dictionary is usually one half, for finding things. The other half keeps order or position: a list, a deque, or a linked list.
- **Store a little extra.** If a question would mean recomputing over all the data, keep its answer up to date as the data changes. A running total kept beside a list of amounts answers in \`O(1)\` instead of \`O(n)\`.

The price is keeping the halves in step. Every method that changes one has to change the other, and that is where the bugs live. Test add, then remove, then add again.

In an interview, say the operations and their target costs out loud before you write the class.`,
  snippets: [
    {
      caption: "A set with a random pick",
      code: `import random

items, where = [], {}          # members, and the index of each
for name in ["ana", "bo", "cy", "dee"]:
    where[name] = len(items)
    items.append(name)

i, last = where.pop("bo"), items.pop()   # remove bo
if last != "bo":
    items[i] = last            # the last member fills the gap
    where[last] = i
print(items)                   # ['ana', 'dee', 'cy']
print(where["dee"])            # 1
print(random.choice(items))    # any one of the three`,
    },
    {
      caption: "An account that keeps its balance",
      code: `class Account:
    def __init__(self):
        self.history = []          # every deposit and withdrawal
        self.balance = 0           # kept up to date, never summed
    def apply(self, amount):
        self.history.append(amount)
        self.balance += amount     # change both together

acct = Account()
for amount in [100, -30, 45, -20]:
    acct.apply(amount)
print(acct.balance)                          # 95, in O(1)
print(acct.balance == sum(acct.history))     # True`,
    },
  ],
  pitfalls: [
    "Updating one half and forgetting the other. If the list changes and the dictionary still holds an old position, later lookups give wrong answers. Change both in the same method.",
    "Removing from the middle of a list with `pop(i)` or `remove(x)`. Every later item shifts, which is `O(n)`. Move the last item into the gap and pop the end instead.",
    "Forgetting the case where the item removed is the last one. Nothing needs to move, and writing it back into its old place would undo the removal.",
    "Recomputing a summary on every call. A balance method that runs `sum(self.history)` is `O(n)` each time. Keep the total as a field and adjust it on each change.",
  ],
  links: [
    { label: "Python wiki: Time complexity of built-in types", href: "https://wiki.python.org/moin/TimeComplexity" },
    { label: "Python reference: random.choice", href: "https://docs.python.org/3/library/random.html#random.choice" },
    { label: "Wikipedia: Abstract data type", href: "https://en.wikipedia.org/wiki/Abstract_data_type" },
  ],
  film: () => {
    const film = new Film();
    const items = ["ana", "bo", "cy", "dee"];
    const where = new Map(items.map((name, i) => [name, i]));
    const list = (tones: Record<number, Tone> = {}) => cells(items, { label: "members", index: true, tones });
    const positions = (tones: Record<string, Tone> = {}) => dict([...where.entries()], { label: "position of each member", tones });
    film.add(
      "A set that can also hand back a random member. The list holds the members, so a random position picks one in a single step. The dictionary records where each member sits.",
      list(),
      positions(),
    );
    const gone = "bo";
    const gap = where.get(gone)!;
    film.add(
      `Remove ${gone}. One lookup in the dictionary says ${gone} is at position ${gap}. Deleting from the middle of the list would shift every member after it.`,
      list({ [gap]: "hot" }),
      positions({ [gone]: "hot" }),
    );
    const last = items.pop()!;
    items[gap] = last;
    film.add(
      `Instead, take the last member, ${last}, off the end, which is quick, and write it into ${gone}'s place. Nothing else in the list moves.`,
      list({ [gap]: "lit" }),
      positions({ [gone]: "hot", [last]: "lit" }),
    );
    where.delete(gone);
    where.set(last, gap);
    film.add(
      `Now bring the dictionary up to date: ${last} is at position ${gap}, and ${gone}'s entry is gone. The two halves changed together, so they still agree.`,
      list({ [gap]: "good" }),
      positions({ [last]: "good" }),
    );
    const added = "eli";
    where.set(added, items.length);
    items.push(added);
    film.add(
      `Add ${added}. It goes on the end of the list at position ${items.length - 1}, and the dictionary records ${items.length - 1}.`,
      list({ [items.length - 1]: "good" }),
      positions({ [added]: "good" }),
    );
    const pick = 2;
    film.add(
      `To pick at random, choose a random position from 0 to ${items.length - 1} and read the member there. This time position ${pick} comes up, which holds ${items[pick]}. Adding, removing and picking each took a few steps, however big the set grows.`,
      list({ [pick]: "lit" }),
      positions(),
      text("random pick", items[pick], "good"),
    );
    return film.frames;
  },
};

/** Techniques added for the side tables: pointer-rewiring, tree-traversal, matrix-traversal, bit-manipulation, union-find, topological-sort, shortest-paths, structure-design. */
export const techniquesTables: Primer[] = [pointerRewiring, treeTraversal, matrixTraversal, bitManipulation, unionFind, topologicalSort, shortestPaths, structureDesign];
