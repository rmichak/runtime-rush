import { Film, bars, cells, grid, span, text, tone } from "@/lib/viz";
import type { Tone } from "@/lib/viz";
import type { Primer } from "./types";

const sorting: Primer = {
  id: "sorting",
  title: "Sorting",
  group: "techniques",
  pattern: "sorting",
  gist: "Sorting puts a list in order. Doing it first often turns a hard question into a simple one, because close values end up side by side.",
  body: `Some questions are hard on a jumbled list and simple on an ordered one. Sorting first is often the whole trick, because three things become true once a list is in order:

- Values that are close together sit next to each other, so you only have to compare neighbors.
- The smallest and the largest sit at the two ends.
- Equal values sit together in one run.

Python has two tools. \`sorted(items)\` returns a new sorted list and leaves the original alone. \`items.sort()\` reorders the list itself and returns \`None\`. Both take \`reverse=True\` for largest first, and \`key=\` to say what to sort by: \`key=len\` sorts words by length. Tuples sort by their first part, then by their second, which is how you sort by two things at once.

Sorting costs a little more than one pass over the list and far less than comparing every pair. The notation is \`O(n log n)\`. Python's sort is also **stable**: items that tie keep the order they arrived in.

Think of sorting when the order of the input does not matter to the answer and you catch yourself wanting to compare everything with everything.`,
  snippets: [
    {
      caption: "sorted() makes a copy, .sort() does not",
      code: `scores = [72, 91, 65, 88]
ranked = sorted(scores)           # a new list
print(ranked)                     # [65, 72, 88, 91]
print(scores)                     # [72, 91, 65, 88]
scores.sort(reverse=True)         # changes the list itself
print(scores)                     # [91, 88, 72, 65]`,
    },
    {
      caption: "The two closest exam scores",
      code: `scores = [71, 90, 58, 84, 64, 93]
scores.sort()                     # [58, 64, 71, 84, 90, 93]
best = None
for i in range(1, len(scores)):
    gap = scores[i] - scores[i - 1]
    if best is None or gap < best[0]:
        best = (gap, scores[i - 1], scores[i])
print(best)                       # (3, 90, 93)`,
    },
    {
      caption: "Rank by score, then by name",
      code: `players = [("mo", 40), ("ivy", 55), ("al", 40), ("bea", 55)]
# highest score first, ties in name order
ranked = sorted(players, key=lambda p: (-p[1], p[0]))
for name, score in ranked:
    print(name, score)
# bea 55
# ivy 55
# al 40
# mo 40`,
    },
    {
      caption: "Is this hand of cards a straight?",
      code: `hand = [7, 4, 6, 5, 8]
cards = sorted(hand)              # [4, 5, 6, 7, 8]
straight = True
for i in range(1, len(cards)):
    if cards[i] != cards[i - 1] + 1:
        straight = False          # a gap or a repeat
print(straight)                   # True`,
    },
  ],
  pitfalls: [
    "`items.sort()` returns `None`. Writing `items = items.sort()` throws the list away. Call `.sort()` on a line of its own, or use `items = sorted(items)`.",
    "Sorting loses the original positions. If the answer needs them, sort pairs of `(value, position)` instead of the bare values.",
    'Numbers stored as text sort like words, so `"10"` comes before `"9"`. Convert them first, or sort with `key=int`.',
    "Sorting inside a loop pays the `O(n log n)` cost on every pass. Sort once, before the loop starts.",
  ],
  links: [
    { label: "Python how-to: Sorting techniques", href: "https://docs.python.org/3/howto/sorting.html" },
    { label: "Python reference: sorted", href: "https://docs.python.org/3/library/functions.html#sorted" },
    { label: "Wikipedia: Sorting algorithm", href: "https://en.wikipedia.org/wiki/Sorting_algorithm" },
  ],
  film: () => {
    const film = new Film();
    const sorted = [58, 64, 71, 84, 90, 93];
    film.add(
      "Six exam scores in the order they were handed in. Which two are closest together? As they stand, every pair has to be compared. That is fifteen comparisons.",
      cells([71, 90, 58, 84, 64, 93], { label: "scores" }),
    );
    film.add("Sort them first. Now scores that are close in value sit side by side.", cells(sorted, { label: "sorted" }));
    const compare = (note: string, i: number, gap: number, best: number, gapTone?: Tone) =>
      film.add(
        note,
        cells(sorted, { label: "sorted", tones: { ...tone(span(0, i - 2), "dim"), ...tone([i - 1, i], "lit") } }),
        text("gap", gap, gapTone),
        text("smallest so far", best, "cool"),
      );
    compare("Only neighbors need comparing now. 58 and 64 are 6 apart. That is the smallest gap so far.", 1, 6, 6, "good");
    compare("64 and 71 are 7 apart. Not smaller, so move on.", 2, 7, 6, "hot");
    compare("71 and 84 are 13 apart. Not smaller.", 3, 13, 6, "hot");
    compare("84 and 90 are 6 apart. A tie, so keep the pair already found.", 4, 6, 6, "hot");
    compare("90 and 93 are 3 apart. A new smallest gap.", 5, 3, 3, "good");
    film.add(
      "Five comparisons instead of fifteen. The two closest scores are 90 and 93.",
      cells(sorted, { label: "sorted", tones: { ...tone(span(0, 3), "dim"), ...tone([4, 5], "good") } }),
      text("smallest gap", 3, "good"),
    );
    return film.frames;
  },
};

const greedy: Primer = {
  id: "greedy",
  title: "Greedy Algorithms",
  group: "techniques",
  pattern: "greedy",
  gist: "A greedy method builds an answer step by step, always taking the choice that looks best right now and never going back on it.",
  body: `A greedy method builds its answer in steps. At each step it takes the choice that looks best right now, locks it in, and moves on. It never goes back to change an earlier choice. That makes greedy code short and fast: often one sort and one pass, or a single pass that remembers the best thing seen so far.

The catch is that the best choice right now is not always part of the best answer overall. Packing the lightest items first fits the most items into a backpack. Ask for the most weight instead and the same rule can leave room unused that one heavier item would have filled. Greedy is only correct when taking the local best can never block the overall best.

So be ready to argue why your rule is safe. A common argument is the swap: take any best answer, swap one of its choices for the greedy choice, and show the result is no worse.

Signs that greedy may fit:

- The question asks for the most, the fewest, the earliest or the cheapest.
- The options can be ranked by one plain measure, such as weight or price.
- Taking one option does not change what the others are worth.`,
  snippets: [
    {
      caption: "Fewest boxes for 30 books",
      code: `boxes = [12, 5, 9, 8, 3]          # books each box holds
books = 30
used = []
for size in sorted(boxes, reverse=True):    # biggest first
    if books <= 0:
        break                     # everything is packed
    used.append(size)
    books -= size
print(used)                       # [12, 9, 8, 5]`,
    },
    {
      caption: "Most items in a backpack",
      code: `weights = [9, 2, 7, 3, 4]         # kilograms
room = 10
packed = []
for w in sorted(weights):         # lightest first
    if w > room:
        break                     # the rest are heavier still
    packed.append(w)
    room -= w
print(packed)                     # [2, 3, 4]`,
    },
    {
      caption: "Fastest lap so far",
      code: `laps = [72, 69, 75, 67, 71, 66]   # seconds per lap
fastest = laps[0]
so_far = []
for lap in laps:
    fastest = min(fastest, lap)   # keep the better of the two
    so_far.append(fastest)
print(so_far)                     # [72, 69, 69, 67, 67, 66]`,
    },
  ],
  pitfalls: [
    "Trusting a greedy rule because it feels natural. Try to break it on a few small cases by hand before you rely on it.",
    "Stopping at the first rule that passes one example. Biggest box first uses the fewest boxes, but it can leave the last box nearly empty. If wasted space mattered, you would need a different rule.",
    "Being greedy about the wrong measure. Lightest first packs the most items, but it does not pack the most weight. The rule has to match the goal.",
    "Forgetting to sort. Lightest first or cheapest first only means something once the options are in that order.",
  ],
  links: [
    { label: "Python reference: min", href: "https://docs.python.org/3/library/functions.html#min" },
    { label: "Wikipedia: Greedy algorithm", href: "https://en.wikipedia.org/wiki/Greedy_algorithm" },
  ],
  film: () => {
    const film = new Film();
    const sorted = [2, 3, 4, 7, 9];
    film.add(
      "Five items, with their weights in kilograms, and a backpack that holds 10. The goal is to carry as many items as possible.",
      bars([9, 2, 7, 3, 4], { label: "weights" }),
      text("room left", 10),
    );
    film.add(
      "The greedy rule here: always take the lightest item that is left. Sorting lines the items up in that order.",
      bars(sorted, { label: "lightest first" }),
      text("room left", 10),
    );
    film.add(
      "Take the 2. It fits. Lock it in and do not look back.",
      bars(sorted, { label: "lightest first", tones: { 0: "lit" } }),
      text("room left", 8),
      text("items packed", 1),
    );
    film.add(
      "Take the 3. It fits.",
      bars(sorted, { label: "lightest first", tones: { 0: "good", 1: "lit" } }),
      text("room left", 5),
      text("items packed", 2),
    );
    film.add(
      "Take the 4. It fits, and 1 kilogram of room is left.",
      bars(sorted, { label: "lightest first", tones: { 0: "good", 1: "good", 2: "lit" } }),
      text("room left", 1),
      text("items packed", 3),
    );
    film.add(
      "The 7 does not fit. Everything after it is heavier still, so stop.",
      bars(sorted, { label: "lightest first", tones: { 0: "good", 1: "good", 2: "good", 3: "hot", 4: "dim" } }),
      text("room left", 1),
      text("items packed", 3),
    );
    film.add(
      "Three items is the most possible. The argument: swapping a packed item for a heavier one only uses up more room, so it can never make space for an extra item.",
      bars(sorted, { label: "lightest first", tones: { 0: "good", 1: "good", 2: "good", 3: "dim", 4: "dim" } }),
      text("items packed", 3, "good"),
    );
    film.add(
      "Change the goal to carrying the most weight and the same rule fails. Lightest first carries 9 kilograms, but the 3 and the 7 together fill all 10. A greedy rule has to be argued for, not assumed.",
      bars(sorted, { label: "lightest first", tones: { 0: "dim", 1: "cool", 2: "dim", 3: "cool", 4: "dim" } }),
      text("lightest first carries", 9, "hot"),
      text("best possible", 10, "good"),
    );
    return film.frames;
  },
};

const prefixSums: Primer = {
  id: "prefix-sums",
  title: "Prefix Sums",
  group: "techniques",
  pattern: "prefix",
  gist: "A prefix sum is a list of running totals. Build it once and the sum of any stretch of the data is a single subtraction.",
  body: `Suppose you have the rainfall for every day of a month and keep being asked "how much rain fell from day 5 to day 12?". Adding up the stretch each time works, but it repeats a lot of adding.

A prefix sum list removes the repeats. Walk the data once and write down the running total after each item. The total for any stretch is then the running total at its end minus the running total before its start. That is one subtraction however long the stretch is, \`O(1)\` per question, after one \`O(n)\` pass to build the list. Other names for it are running total and cumulative sum.

The usual convention is to start the prefix list with a 0, meaning "nothing added yet". The list then has one more entry than the data, \`prefix[i]\` is the sum of the first \`i\` items, and the sum of \`data[a:b]\` is \`prefix[b] - prefix[a]\`. Thanks to the 0, a stretch that starts at the very beginning needs no special case.

The same trick works for other running quantities, such as a running maximum or a running product.

Think of it when the data stays the same and you are asked about many stretches of it, or when a question is about the total between two points.`,
  snippets: [
    {
      caption: "Build the running totals",
      code: `rain = [6, 0, 2, 5, 0, 3]         # millimeters per day
prefix = [0]                      # nothing added yet
for mm in rain:
    prefix.append(prefix[-1] + mm)
print(prefix)                     # [0, 6, 6, 8, 13, 13, 16]`,
    },
    {
      caption: "Rain between two days",
      code: `rain = [6, 0, 2, 5, 0, 3]
prefix = [0, 6, 6, 8, 13, 13, 16]
# days 2, 3 and 4 are the slice rain[2:5]
print(prefix[5] - prefix[2])      # 7
print(sum(rain[2:5]))             # 7, the slow way
# a stretch from the start: rain[0:4]
print(prefix[4] - prefix[0])      # 13`,
    },
    {
      caption: "A bank balance with accumulate",
      code: `from itertools import accumulate

moves = [200, -50, -30, 120, -80]     # money in and out
balance = list(accumulate(moves))
print(balance)                    # [200, 150, 120, 240, 160]
# no leading 0 unless you ask for one
print(list(accumulate(moves, initial=0)))
# [0, 200, 150, 120, 240, 160]`,
    },
    {
      caption: "Pages before each chapter",
      code: `pages = [12, 30, 18, 25]          # pages in each chapter
before = [0]
for count in pages:
    before.append(before[-1] + count)
print(before)                     # [0, 12, 42, 60, 85]
# pages in the middle two chapters, pages[1:3]
print(before[3] - before[1])      # 48`,
    },
  ],
  pitfalls: [
    "Off by one. With a leading 0, the sum of `data[a:b]` is `prefix[b] - prefix[a]`. Without it every index shifts and a stretch starting at 0 needs its own case. Pick one convention and keep to it.",
    "Rebuilding the prefix list for every question. Build it once, outside the loop, then answer every question from it.",
    "Changing the data after building the list. Every running total after the changed item is now out of date.",
    "`itertools.accumulate` leaves out the leading 0 unless you pass `initial=0`.",
  ],
  links: [
    { label: "Python reference: itertools.accumulate", href: "https://docs.python.org/3/library/itertools.html#itertools.accumulate" },
    { label: "Wikipedia: Prefix sum", href: "https://en.wikipedia.org/wiki/Prefix_sum" },
  ],
  film: () => {
    const film = new Film();
    const rain = [6, 0, 2, 5, 0, 3];
    const prefix = [0, 6, 6, 8, 13, 13, 16];
    const days = (lit: number[]) => cells(rain, { label: "rain per day", index: true, tones: tone(lit, "lit") });
    const totals = (upTo: number, tones: Record<number, Tone> = {}) =>
      cells(prefix.slice(0, upTo + 1), { label: "running total", index: true, tones });
    film.add(
      "Rain in millimeters for six days, numbered from 0. We will be asked for the total between many pairs of days.",
      days([]),
    );
    film.add(
      "Start a second row holding a single 0. It stands for the total before any day has been added.",
      days([]),
      totals(0, { 0: "lit" }),
    );
    film.add(
      "Walk the days once. Each new entry is the entry before it plus that day's rain. 0 plus 6 is 6.",
      days([0]),
      totals(1, { 1: "lit" }),
    );
    film.add("Keep going. 6 plus 0 is 6, then 6 plus 2 is 8.", days([1, 2]), totals(3, { 2: "lit", 3: "lit" }));
    film.add(
      "Finish the pass. The last entry, 16, is the rain for all six days.",
      days([3, 4, 5]),
      totals(6, { 4: "lit", 5: "lit", 6: "lit" }),
    );
    film.add(
      "Now a question. How much rain fell on days 2, 3 and 4? The slow way adds those three cells every time it is asked.",
      days([2, 3, 4]),
      totals(6),
      text("2 + 5 + 0", 7),
    );
    film.add(
      "The fast way uses two entries. Take the total after day 4, which is 13, and subtract the total before day 2, which is 6.",
      days([2, 3, 4]),
      totals(6, { 5: "good", 2: "cool" }),
      text("13 - 6", 7, "good"),
    );
    film.add(
      "Another question: days 0 to 3. The stretch starts at the very beginning, so the entry to subtract is the leading 0. That is why it is there.",
      days([0, 1, 2, 3]),
      totals(6, { 4: "good", 0: "cool" }),
      text("13 - 0", 13, "good"),
    );
    return film.frames;
  },
};

const dynamicProgramming: Primer = {
  id: "dynamic-programming",
  title: "Dynamic Programming",
  group: "techniques",
  pattern: "dp",
  gist: "Dynamic programming solves each small version of a problem once, stores the answer, and builds bigger answers from the stored ones.",
  body: `Some problems are made of smaller copies of themselves, and the same small copies come up again and again. Solving each one from scratch every time is very slow. Dynamic programming, DP for short, solves each small version once, writes the answer in a table, and looks it up from then on.

Those repeated small versions are called **overlapping subproblems**. They are the sign that DP applies. Typical wording: count the ways, find the cheapest, find the longest, or decide whether something can be done at all.

Before writing code, answer three questions:

- What does one table entry mean? Say it as a full sentence.
- How is an entry worked out from earlier entries?
- Which entries do you know at the start, without working anything out?

There are two ways to write it. **Top-down** is a recursive function that remembers its results. Remembering them is called memoization, and \`functools.lru_cache\` can do it for you. **Bottom-up** fills the table in a loop, smallest cases first, and is also called tabulation. Both do the same work. Top-down is often quicker to write. Bottom-up avoids deep recursion.

The cost is usually the number of table entries times the work for one entry.`,
  snippets: [
    {
      caption: "Cheapest climb, bottom-up",
      code: `# You pay the toll of every step you land on.
# Climb one or two steps at a time, starting on step 0 or 1.
toll = [4, 1, 6, 2, 5, 1]
best = [0] * len(toll)            # best[i]: cheapest way to step i
best[0] = toll[0]                 # known at the start
best[1] = toll[1]
for i in range(2, len(toll)):
    best[i] = toll[i] + min(best[i - 1], best[i - 2])
print(best)                       # [4, 1, 7, 3, 8, 4]
print(best[-1])                   # 4, the cheapest way to the top`,
    },
    {
      caption: "The same climb, top-down",
      code: `toll = [4, 1, 6, 2, 5, 1]
memo = {}                         # step number: cheapest total

def cheapest(i):
    if i < 2:
        return toll[i]            # known at the start
    if i not in memo:             # work it out once only
        before = min(cheapest(i - 1), cheapest(i - 2))
        memo[i] = toll[i] + before
    return memo[i]

print(cheapest(5))                # 4
print(memo)                       # {2: 7, 3: 3, 4: 8, 5: 4}`,
    },
    {
      caption: "Count routes through a grid",
      code: `# Move only right or down, from the top left square.
rows, cols = 3, 4
# ways[r][c]: number of routes that end on that square
ways = [[1] * cols for _ in range(rows)]
for r in range(1, rows):
    for c in range(1, cols):
        ways[r][c] = ways[r - 1][c] + ways[r][c - 1]
for row in ways:
    print(row)
# [1, 1, 1, 1]
# [1, 2, 3, 4]
# [1, 3, 6, 10]`,
    },
  ],
  pitfalls: [
    "Starting to code before you can say in one sentence what a table entry means. If the meaning is fuzzy, the rule for filling it in will be wrong.",
    "Filling the table in the wrong order, or with wrong starting entries. Every entry you read must already hold its final value, so loop from the small cases toward the big one.",
    "Recursion without the memo. It still gives the right answer, but it solves the same small versions over and over and can take far too long.",
    "`[[0] * cols] * rows` makes every row the same list, so writing to one row changes them all. Use `[[0] * cols for _ in range(rows)]`.",
  ],
  links: [
    { label: "Python reference: functools.lru_cache", href: "https://docs.python.org/3/library/functools.html#functools.lru_cache" },
    { label: "Wikipedia: Dynamic programming", href: "https://en.wikipedia.org/wiki/Dynamic_programming" },
    { label: "Wikipedia: Memoization", href: "https://en.wikipedia.org/wiki/Memoization" },
  ],
  film: () => {
    const film = new Film();
    const full = [
      [1, 1, 1, 1],
      [1, 2, 3, 4],
      [1, 3, 6, 10],
    ];
    // The table with every square after (row, col) in reading order still unknown.
    const table = (row: number, col: number, tones: Record<string, Tone>) =>
      grid(
        full.map((line, r) => line.map((value, c) => (r === 0 || c === 0 || r < row || (r === row && c <= col) ? value : "?"))),
        { label: "routes to each square", tones },
      );
    film.add(
      "A grid of squares, 3 down and 4 across. Start at S and finish at E, moving only right or down. How many different routes are there?",
      grid(
        [
          ["S", "", "", ""],
          ["", "", "", ""],
          ["", "", "", "E"],
        ],
        { label: "the grid", tones: { "0,0": "lit", "2,3": "lit" } },
      ),
    );
    film.add(
      "First, decide what one table entry means. Here each square will hold the number of different routes from the start to that square.",
      grid(
        full.map((line) => line.map(() => "?")),
        { label: "routes to each square" },
      ),
    );
    film.add(
      "Next, the entries you know without working anything out. Along the top row you can only have come from the left. Down the left side, only from above. One route each.",
      table(0, 0, { "0,0": "cool", "0,1": "cool", "0,2": "cool", "0,3": "cool", "1,0": "cool", "2,0": "cool" }),
    );
    film.add(
      "Last, the rule for every other entry. You step onto a square from above or from the left, so its count is those two counts added together. 1 plus 1 is 2.",
      table(1, 1, { "1,1": "lit", "0,1": "cool", "1,0": "cool" }),
    );
    film.add(
      "The next square along: 1 from above plus 2 from the left makes 3.",
      table(1, 2, { "1,2": "lit", "0,2": "cool", "1,1": "cool" }),
    );
    film.add(
      "The end of the row: 1 plus 3 makes 4. Each entry is worked out once and after that only looked up.",
      table(1, 3, { "1,3": "lit", "0,3": "cool", "1,2": "cool" }),
    );
    film.add(
      "Start the last row. 2 from above plus 1 from the left makes 3.",
      table(2, 1, { "2,1": "lit", "1,1": "cool", "2,0": "cool" }),
    );
    film.add("3 from above plus 3 from the left makes 6.", table(2, 2, { "2,2": "lit", "1,2": "cool", "2,1": "cool" }));
    film.add(
      "The last square: 4 plus 6 makes 10. There are 10 routes, and not one of them had to be traced out.",
      table(2, 3, { "2,3": "good", "1,3": "cool", "2,2": "cool" }),
      text("routes", 10, "good"),
    );
    return film.frames;
  },
};

const graphSearch: Primer = {
  id: "graph-search",
  title: "Graph Search",
  group: "techniques",
  pattern: "graph",
  gist: "A graph is things joined to other things. Searching it means starting at one and working outward to everything it can reach.",
  body: `A graph is a set of things with connections between them: rooms joined by doors, squares on a board beside other squares, people who are friends. The things are called nodes (or vertices) and the connections are called edges. In Python a graph is often a dictionary from each node to a list of its neighbors, or a grid where a cell's neighbors are the cells beside it.

Searching means starting at one node and exploring outward. There are two classic orders.

- **Breadth-first search** (BFS) keeps a queue of nodes waiting to be explored. It visits everything one step away, then everything two steps away, and so on. Nearer nodes always come first, so the first time it reaches a node is by the fewest steps.
- **Depth-first search** (DFS) follows one path as far as it goes, then backs up and tries the next. It uses a stack, or recursion, which is a stack kept for you.

Both need a **visited set**: a record of the nodes already seen. Without it, any loop in the graph sends the search around in circles forever.

Each node and each connection is handled once, so the cost is \`O(nodes + edges)\`.

Use BFS when the question asks for the fewest steps or the nearest thing. Either one answers "can I get from here to there?".`,
  snippets: [
    {
      caption: "A graph as a dictionary",
      code: `pals = {
    "ana": ["bo", "cy"],
    "bo": ["ana", "dee"],
    "cy": ["ana"],
    "dee": ["bo"],
    "eli": ["fay"],
    "fay": ["eli"],
}
print(pals["bo"])                 # ['ana', 'dee']`,
    },
    {
      caption: "Are two people linked? Depth-first",
      code: `pals = {"ana": ["bo", "cy"], "bo": ["ana", "dee"], "cy": ["ana"],
        "dee": ["bo"], "eli": ["fay"], "fay": ["eli"]}
def linked(a, b):
    seen, stack = {a}, [a]
    while stack:
        person = stack.pop()          # newest first
        if person == b:
            return True
        for pal in pals[person]:
            if pal not in seen:
                seen.add(pal)
                stack.append(pal)
    return False
print(linked("ana", "dee"), linked("ana", "fay"))    # True False`,
    },
    {
      caption: "Fewest moves in a maze. Breadth-first",
      code: `from collections import deque
maze = ["S...", ".##.", "..E."]   # S start, E exit, # wall
queue = deque([(0, 0, 0)])        # row, column, moves so far
seen = {(0, 0)}
while queue:
    r, c, moves = queue.popleft()     # oldest first
    if maze[r][c] == "E":
        print(moves)              # 4
        break
    for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
        inside = 0 <= nr < 3 and 0 <= nc < 4
        if inside and maze[nr][nc] != "#" and (nr, nc) not in seen:
            seen.add((nr, nc))
            queue.append((nr, nc, moves + 1))`,
    },
  ],
  pitfalls: [
    "Leaving out the visited set. As soon as the graph has a loop, the search goes around it forever.",
    "Marking a node as visited only when it comes out of the queue. The same node can then be added many times. Mark it at the moment you add it.",
    "Using `list.pop(0)` as a queue. It shifts every other item along each time. `collections.deque` has a fast `popleft()`.",
    "Expecting depth-first search to give the fewest steps. It finds a path, not the shortest one. Use breadth-first when steps are being counted.",
  ],
  links: [
    { label: "Python reference: collections.deque", href: "https://docs.python.org/3/library/collections.html#collections.deque" },
    { label: "Wikipedia: Breadth-first search", href: "https://en.wikipedia.org/wiki/Breadth-first_search" },
    { label: "Wikipedia: Depth-first search", href: "https://en.wikipedia.org/wiki/Depth-first_search" },
  ],
  film: () => {
    const film = new Film();
    const maze = ["S...", ".##.", "..E."];
    // The maze with some squares showing a move count in place of their symbol.
    const draw = (counts: Record<string, number>, tones: Record<string, Tone>) => {
      const walls: Record<string, Tone> = {};
      const rows = maze.map((line, r) =>
        [...line].map((symbol, c) => {
          const key = `${r},${c}`;
          if (symbol === "#") walls[key] = "dim";
          if (key in counts) return counts[key];
          return symbol === "." ? "" : symbol;
        }),
      );
      return grid(rows, { label: "maze", tones: { ...walls, ...tones } });
    };
    film.add(
      "A small maze. S is the start, E is the exit and # is a wall. You may step up, down, left or right. What is the fewest moves from S to E?",
      draw({}, { "0,0": "lit", "2,2": "lit" }),
    );
    film.add(
      "Breadth-first search explores in waves. The start is 0 moves away. Mark it as visited and put it in the queue, the line of squares waiting to be explored.",
      draw({ "0,0": 0 }, { "0,0": "lit" }),
      text("moves away", 0),
    );
    film.add(
      "Take the start from the front of the queue and look at its neighbors. Two are open and not yet visited. Both are 1 move away. They join the back of the queue.",
      draw({ "0,0": 0, "0,1": 1, "1,0": 1 }, { "0,0": "cool", "0,1": "lit", "1,0": "lit" }),
      text("moves away", 1),
    );
    film.add(
      "The queue hands squares back oldest first, so both 1s are explored before anything farther out. Their new neighbors are 2 moves away.",
      draw(
        { "0,0": 0, "0,1": 1, "1,0": 1, "0,2": 2, "2,0": 2 },
        { "0,0": "cool", "0,1": "cool", "1,0": "cool", "0,2": "lit", "2,0": "lit" },
      ),
      text("moves away", 2),
    );
    film.add(
      "The next wave is 3 moves away. A square that already holds a number is in the visited set, so the search never steps back onto it.",
      draw(
        { "0,0": 0, "0,1": 1, "1,0": 1, "0,2": 2, "2,0": 2, "0,3": 3, "2,1": 3 },
        { "0,0": "cool", "0,1": "cool", "1,0": "cool", "0,2": "cool", "2,0": "cool", "0,3": "lit", "2,1": "lit" },
      ),
      text("moves away", 3),
    );
    film.add(
      "The wave after that is 4 moves away, and one of its squares is the exit. Nearer squares always leave the queue first, so no shorter way can exist.",
      draw(
        { "0,0": 0, "0,1": 1, "1,0": 1, "0,2": 2, "2,0": 2, "0,3": 3, "2,1": 3, "1,3": 4, "2,2": 4 },
        {
          "0,0": "cool",
          "0,1": "cool",
          "1,0": "cool",
          "0,2": "cool",
          "2,0": "cool",
          "0,3": "cool",
          "2,1": "cool",
          "1,3": "lit",
          "2,2": "good",
        },
      ),
      text("moves away", 4),
    );
    film.add(
      "The fewest moves is 4. Reading the numbers back from the exit down to 0 gives the route.",
      draw(
        { "0,0": 0, "0,1": 1, "1,0": 1, "0,2": 2, "2,0": 2, "0,3": 3, "2,1": 3, "1,3": 4, "2,2": 4 },
        {
          "0,0": "good",
          "1,0": "good",
          "2,0": "good",
          "2,1": "good",
          "2,2": "good",
          "0,1": "dim",
          "0,2": "dim",
          "0,3": "dim",
          "1,3": "dim",
        },
      ),
      text("fewest moves", 4, "good"),
    );
    film.add(
      "Depth-first search follows one path as far as it goes before trying another. Heading right first, it also reaches the exit, but in 6 moves. It tells you a way exists, not the shortest way.",
      draw(
        { "0,0": 0, "0,1": 1, "0,2": 2, "0,3": 3, "1,3": 4, "2,3": 5, "2,2": 6 },
        { "0,0": "cool", "0,1": "cool", "0,2": "cool", "0,3": "cool", "1,3": "cool", "2,3": "cool", "2,2": "lit" },
      ),
      text("moves this way", 6, "hot"),
    );
    return film.frames;
  },
};

const backtracking: Primer = {
  id: "backtracking",
  title: "Backtracking",
  group: "techniques",
  pattern: "backtracking",
  gist: "Backtracking builds an answer one choice at a time. When a choice cannot work, it undoes that choice and tries the next.",
  body: `Some questions ask for every arrangement, every selection, or any one arrangement that obeys a set of rules. No formula hands you the answer. The possibilities have to be tried, and backtracking is the tidy way to try them.

Picture a tree of decisions. You make one choice, then move on to the next decision. When the answer is complete, record it. When you hit a dead end, step back, undo the last choice, and try the next option. This is a depth-first search where the things being explored are decisions instead of places.

The code has the same three-part shape almost every time:

- **Choose**: add one option to the answer being built.
- **Explore**: call the same function to make the remaining choices.
- **Un-choose**: take that option off again so the next one starts clean.

**Pruning** keeps the work down. If a partial answer already breaks a rule, stop there. Nothing built on top of it can be valid, so the whole branch is skipped.

It can still be slow, because the number of possibilities grows very fast: three letters have 6 orders, ten letters have over three million. It suits small inputs.

Think of it when the question says "all", "every" or "list the ways", and an answer is built from a series of choices.`,
  snippets: [
    {
      caption: "Every order of three letters",
      code: `def orders(letters, path, out):
    if len(path) == len(letters):
        out.append("".join(path))     # a finished answer
        return
    for ch in letters:
        if ch in path:
            continue                  # already used
        path.append(ch)               # choose
        orders(letters, path, out)    # explore
        path.pop()                    # un-choose

found = []
orders("abc", [], found)
print(found)    # ['abc', 'acb', 'bac', 'bca', 'cab', 'cba']`,
    },
    {
      caption: "Every team of two from four people",
      code: `people = ["ana", "bo", "cy", "dee"]
found = []
def teams(start, team):
    if len(team) == 2:
        found.append(team[:])         # save a copy
        return
    for i in range(start, len(people)):
        team.append(people[i])        # choose
        teams(i + 1, team)            # explore later people only
        team.pop()                    # un-choose

teams(0, [])
print(len(found))                     # 6
print(found[0], found[-1])            # ['ana', 'bo'] ['cy', 'dee']`,
    },
    {
      caption: "Rows of lights, no two reds touching",
      code: `def rows(n, row, out):
    if len(row) == n:
        out.append("".join(row))
        return
    for color in "RG":                # red or green
        if color == "R" and row and row[-1] == "R":
            continue                  # prune: reds would touch
        row.append(color)
        rows(n, row, out)
        row.pop()

found = []
rows(3, [], found)
print(found)        # ['RGR', 'RGG', 'GRG', 'GGR', 'GGG']`,
    },
  ],
  pitfalls: [
    "Forgetting to un-choose. The leftover choice leaks into the next branch, and the answers come out wrong or too long.",
    "Saving the list you are still building. `out.append(path)` stores the same list every time, and it ends up empty. Save a copy with `path[:]`, or a joined string.",
    "Checking the rules only when an answer is complete. It works, but every dead branch gets explored to the bottom first. Check as early as you can.",
    "Using it on large inputs. The possibilities multiply fast: 10 items already have 3,628,800 orders.",
  ],
  links: [
    { label: "Python reference: itertools.permutations", href: "https://docs.python.org/3/library/itertools.html#itertools.permutations" },
    { label: "Python reference: itertools.combinations", href: "https://docs.python.org/3/library/itertools.html#itertools.combinations" },
    { label: "Wikipedia: Backtracking", href: "https://en.wikipedia.org/wiki/Backtracking" },
  ],
  film: () => {
    const film = new Film();
    const row = (lights: string, tones: Record<number, Tone> = {}) => cells([...lights], { label: "row being built", tones });
    const found = (rows: string[], tones: Record<number, Tone> = {}) => cells(rows, { label: "rows found", tones });
    film.add(
      "Build every row of three lights. Each light is red or green, and there is one rule: two reds may not sit side by side.",
      row("???"),
      found([]),
    );
    film.add("Choose: put red in the first place.", row("R??", { 0: "lit" }), found([]));
    film.add(
      "Explore the second place, trying red first. Two reds would touch. Stop here, because nothing built on this start can be valid. Stopping early like this is called pruning.",
      row("RR?", { 0: "cool", 1: "hot" }),
      found([]),
    );
    film.add(
      "Un-choose that red and try the next option, green. That is allowed.",
      row("RG?", { 0: "cool", 1: "lit" }),
      found([]),
    );
    film.add(
      "Third place: red after green is fine. The row is complete, so record it.",
      row("RGR", { 0: "good", 1: "good", 2: "good" }),
      found(["RGR"], { 0: "good" }),
    );
    film.add(
      "Un-choose the last light and try green there. Another complete row.",
      row("RGG", { 0: "good", 1: "good", 2: "good" }),
      found(["RGR", "RGG"], { 1: "good" }),
    );
    film.add(
      "Both options for the third place are used up, so step back. Both options for the second place are used up too. Step back again and un-choose the first red.",
      row("???"),
      found(["RGR", "RGG"]),
    );
    film.add("Choose green for the first place and repeat the same steps.", row("G??", { 0: "lit" }), found(["RGR", "RGG"]));
    film.add(
      "After green then red, a second red is pruned. Green completes the row instead.",
      row("GRG", { 0: "good", 1: "good", 2: "good" }),
      found(["RGR", "RGG", "GRG"], { 2: "good" }),
    );
    film.add(
      "Green then green can end in red or in green. Both are complete rows.",
      row("GGG", { 0: "good", 1: "good", 2: "good" }),
      found(["RGR", "RGG", "GRG", "GGR", "GGG"], { 3: "good", 4: "good" }),
    );
    film.add(
      "Five rows found. Eight rows were possible. The three with touching reds were dropped the moment they went wrong, not after they were finished.",
      found(["RGR", "RGG", "GRG", "GGR", "GGG"], tone(span(0, 4), "good")),
      text("rows found", 5, "good"),
      text("rows ruled out", 3, "hot"),
    );
    return film.frames;
  },
};

// In order: sorting, greedy, prefix-sums, dynamic-programming, graph-search, backtracking.
export const techniquesAdvanced: Primer[] = [sorting, greedy, prefixSums, dynamicProgramming, graphSearch, backtracking];
