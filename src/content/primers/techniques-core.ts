import { Film, bars, cells, dict, grid, span, text, tone } from "@/lib/viz";
import type { Tone } from "@/lib/viz";
import type { Primer } from "./types";

const bigO: Primer = {
  id: "big-o",
  title: "Big O Notation",
  group: "techniques",
  gist: "Big O describes how the number of steps a piece of code takes grows as its input grows. It is how programmers compare speed without a stopwatch.",
  body: `Seconds are a poor way to compare two solutions, because they depend on the computer. Count steps instead. If the input has \`n\` items, roughly how many steps does the code take, and how does that number grow as \`n\` grows? The answer is written with a capital O and read aloud as "O of n". You will also hear it called time complexity.

For a list of 100,000 items:

- \`O(1)\`, constant: a few steps whatever the size. Reading \`items[5]\`, or one dictionary lookup.
- \`O(log n)\`, logarithmic: about 17 steps. Each step discards half of what is left.
- \`O(n)\`, linear: about 100,000 steps. One loop over the list.
- \`O(n log n)\`: about 1.7 million steps. Sorting costs this.
- \`O(n^2)\`, quadratic: 10 billion steps. Far too slow.

The usual source of \`O(n^2)\` is a loop inside a loop over the same list. Many interview problems come down to removing that inner loop.

Big O keeps only the fastest-growing part and drops constant multipliers. Two loops one after the other are \`O(n)\`, not \`O(2n)\`.

Memory is counted the same way and is called space complexity. A few variables is \`O(1)\` space. A new list or dictionary that can grow as large as the input is \`O(n)\` space.

In an interview, say both before you are asked: "One pass over the list, so O of n time. The set can end up holding every item, so O of n space."`,
  snippets: [
    {
      caption: "A loop inside a loop multiplies",
      code: `def one_loop(n):
    steps = 0
    for i in range(n):
        steps += 1
    return steps

def loop_in_loop(n):
    steps = 0
    for i in range(n):
        for j in range(n):
            steps += 1
    return steps

print(one_loop(1000), loop_in_loop(1000))   # 1000 1000000`,
    },
    {
      caption: "Steps for 100,000 items",
      code: `import math

n = 100000
print(1)                          # O(1): 1
print(round(math.log2(n)))        # O(log n): 17
print(n)                          # O(n): 100000
print(round(n * math.log2(n)))    # O(n log n): 1660964
print(n * n)                      # O(n^2): 10000000000`,
    },
    {
      caption: "Space counts too",
      code: `scores = [70, 85, 90, 60]

total = 0                  # O(1) space: one number
for s in scores:           # O(n) time: one pass
    total += s
print(total)               # 305

doubled = []               # O(n) space: grows with the input
for s in scores:
    doubled.append(s * 2)
print(doubled)             # [140, 170, 180, 120]`,
    },
  ],
  pitfalls: [
    "A hidden loop still counts. `x in some_list`, `some_list.count(x)`, `min`, `sum` and slicing each walk the list, so calling one inside a loop gives `O(n^2)`.",
    "Loops one after the other add. Only a loop inside a loop multiplies. Two separate passes over a list are still `O(n)`.",
    "Big O describes growth, not exact speed. On ten items an `O(n^2)` solution can be the quicker one. The difference shows once the input is large.",
    "Leaving out space. Copying the input, filling a dictionary, and recursing deeply all use memory that grows with `n`.",
  ],
  links: [
    { label: "Python wiki: Time complexity of built-in types", href: "https://wiki.python.org/moin/TimeComplexity" },
    { label: "Python FAQ: How are lists implemented?", href: "https://docs.python.org/3/faq/design.html#how-are-lists-implemented-in-cpython" },
    { label: "Wikipedia: Big O notation", href: "https://en.wikipedia.org/wiki/Big_O_notation" },
  ],
  film: () => {
    const film = new Film();
    // Names under the bars. They are short, with non-breaking spaces, because a bar is only 44px wide.
    const kinds = { "1": 0, "log n": 1, n: 2, "n log n": 3, "n^2": 4 };
    // One bar per kind of growth, for a list of n items (n is a power of two).
    const chart = (n: number, tones: Record<number, Tone>) => {
      const halvings = Math.round(Math.log2(n));
      return bars([1, halvings, n, n * halvings, n * n], { label: `steps for a list of ${n} items`, pointers: kinds, tones });
    };
    film.add("Each bar shows how many steps one kind of code takes on a list of 16 items. Constant: one step, whatever the size of the list.", chart(16, { 0: "lit" }));
    film.add("Logarithmic: 4 steps, because 16 can be cut in half 4 times before a single item is left.", chart(16, { 1: "lit" }));
    film.add("Linear: 16 steps. One look at each item.", chart(16, { 2: "lit" }));
    film.add("The fourth kind is linear times logarithmic: 64 steps. A good sort does about this much work.", chart(16, { 3: "lit" }));
    film.add("Quadratic: 256 steps. Every item is paired with every item, which is what a loop inside a loop does.", chart(16, { 4: "lit" }));
    film.add(
      "Now double the list to 32 items. Constant did not move. Logarithmic gained one step. Linear doubled. Quadratic went up four times.",
      chart(32, { 4: "hot" }),
    );
    film.add("Double it again to 64. Next to the quadratic bar the first three can hardly be seen, and the gap keeps widening.", chart(64, { 4: "hot" }));
    film.add(
      "At 100,000 items the bars could not be drawn to scale. These are the step counts. The first four finish in a blink. The last one does not.",
      cells(["1", "17", "100,000", "1.7 million", "10 billion"], {
        label: "steps for a list of 100,000 items",
        pointers: kinds,
        tones: { ...tone(span(0, 3), "good"), 4: "hot" },
      }),
    );
    return film.frames;
  },
};

const recursion: Primer = {
  id: "recursion",
  title: "Recursion",
  group: "techniques",
  gist: "A recursive function solves a problem by calling itself on a smaller piece of it, until the piece is small enough to answer directly.",
  body: `Some problems contain smaller copies of themselves. A folder holds files and more folders. To count every file, count the ones in this folder, then ask the same question of each folder inside it. A function that hands a smaller version of its own job back to itself is called **recursive**.

Every recursive function needs two parts:

- **Base case**: an input small enough to answer with no further calls. An empty folder. A countdown that has reached zero.
- **Recursive case**: do one piece of the work, then call yourself on an input that is closer to the base case.

Python tracks the unfinished calls in a pile named the **call stack**. Each call waits there until the call it made returns. The pile is limited to about 1000 calls. Go deeper and Python stops with \`RecursionError\`, which nearly always means the base case is missing or is never reached.

Recursion fits data that is nested or branching: folders, lists inside lists, family trees, mazes. For a flat list, a loop is usually clearer and has no depth limit.

A recursive function can be asked the same question many times and redo the work each time. The fix is to save each answer the first time it is worked out, which is called memoization. \`functools.lru_cache\` does it for you.`,
  snippets: [
    {
      caption: "Countdown: base case first",
      code: `def countdown(n):
    if n == 0:              # base case: stop here
        print("liftoff")
        return
    print(n)
    countdown(n - 1)        # recursive case: a smaller n

countdown(3)
# 3
# 2
# 1
# liftoff`,
    },
    {
      caption: "Factorial: answers come back up",
      code: `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

print(factorial(5))     # 120, which is 5 * 4 * 3 * 2 * 1`,
    },
    {
      caption: "Total of lists inside lists",
      code: `def total(items):
    result = 0
    for item in items:
        if isinstance(item, list):
            result += total(item)   # a list inside: ask again
        else:
            result += item
    return result

print(total([1, [2, 3], [4, [5, 6]]]))   # 21`,
    },
    {
      caption: "No base case: RecursionError",
      code: `import sys

def forever(n):
    return forever(n + 1)       # nothing ever stops this

print(sys.getrecursionlimit())  # 1000
try:
    forever(0)
except RecursionError as error:
    print("stopped:", error)
# stopped: maximum recursion depth exceeded`,
    },
  ],
  pitfalls: [
    "Leaving out the base case, or writing a recursive call that never gets closer to it. Either way the calls pile up until Python raises `RecursionError`.",
    "Making the recursive call but dropping its answer. Write `return n * factorial(n - 1)`. A bare `factorial(n - 1)` on its own line throws the result away and the function returns `None`.",
    "Recursing over long flat data. Handling a list of 5,000 items one item per call goes 5,000 calls deep and hits the limit. Use a loop for that.",
    "Forgetting that waiting calls use memory. Recursion that goes `n` calls deep takes `O(n)` space even when it builds no lists.",
  ],
  links: [
    { label: "Python docs: RecursionError", href: "https://docs.python.org/3/library/exceptions.html#RecursionError" },
    { label: "Python docs: functools.lru_cache", href: "https://docs.python.org/3/library/functools.html#functools.lru_cache" },
    { label: "Wikipedia: Recursion in computer science", href: "https://en.wikipedia.org/wiki/Recursion_(computer_science)" },
  ],
  film: () => {
    const film = new Film();
    const stack = (calls: string[], tones: Record<number, Tone>) => cells(calls, { label: "call stack, newest call on the right", tones });
    film.add(
      "Ask for the factorial of 4. It is 4 times the factorial of 3, which is not known yet. So this call waits on the call stack.",
      stack(["fact(4)"], { 0: "lit" }),
    );
    film.add(
      "The factorial of 3 needs the factorial of 2. A second call joins the stack while the first one keeps waiting.",
      stack(["fact(4)", "fact(3)"], { 0: "cool", 1: "lit" }),
    );
    film.add(
      "The factorial of 2 needs the factorial of 1. Three calls are waiting now, each for the one to its right.",
      stack(["fact(4)", "fact(3)", "fact(2)"], { 0: "cool", 1: "cool", 2: "lit" }),
    );
    film.add(
      "The factorial of 1 is the base case. It answers 1 straight away, with no further calls.",
      stack(["fact(4)", "fact(3)", "fact(2)", "fact(1)"], { 0: "cool", 1: "cool", 2: "cool", 3: "good" }),
      text("returns", 1, "good"),
    );
    film.add(
      "That call is finished and leaves the stack. The factorial of 2 has what it was waiting for and can multiply: 2 times 1.",
      stack(["fact(4)", "fact(3)", "fact(2)"], { 0: "cool", 1: "cool", 2: "good" }),
      text("returns", "2 x 1 = 2", "good"),
    );
    film.add(
      "The factorial of 3 gets 2 back and returns 3 times 2.",
      stack(["fact(4)", "fact(3)"], { 0: "cool", 1: "good" }),
      text("returns", "3 x 2 = 6", "good"),
    );
    film.add("The first call gets 6 back and returns 4 times 6.", stack(["fact(4)"], { 0: "good" }), text("returns", "4 x 6 = 24", "good"));
    film.add(
      "The stack is empty and the answer is 24. Calls pile up on the way down to the base case, then finish in reverse order on the way back.",
      stack([], {}),
      text("answer", 24, "good"),
    );
    return film.frames;
  },
};

const hashing: Primer = {
  id: "hashing",
  title: "Hashing",
  group: "techniques",
  pattern: "hashmap",
  gist: "Hashing means saving what you have seen in a dictionary or set as you go, so a later question is answered at once instead of by searching again.",
  body: `Many slow solutions are slow for one reason: they keep searching the same data. For every guest at the door, read down the whole guest book. For every word, scan back through everything read so far. That is a loop inside a loop, \`O(n^2)\`.

Hashing swaps the inner search for a lookup. As you go through the data, save what you learn in a dictionary or a set. Both find a key in about the same time however much they hold, \`O(1)\`, so the inner loop disappears and one pass is enough: \`O(n)\`. The name comes from the hash, a number Python works out from each key to decide where to store it. Other languages call these containers hash maps and hash sets.

You pay in memory. The dictionary may end up holding every item, which is \`O(n)\` extra space. Say that trade out loud in an interview.

The real decision is the key. Ask "what will I want to look up later?" That is the key. Whatever you want handed back is the value.

- If you only need to know whether something was seen, use a set.
- If you need a fact about it, such as where it was, use a dictionary.

The Dictionaries and Sets pages cover the syntax.`,
  snippets: [
    {
      caption: "Have I met this guest before",
      code: `guest_book = ["ana", "bo", "cy", "dee", "eli"]
arrivals = ["cy", "zed", "ana"]

met = set(guest_book)          # read the book once
for name in arrivals:
    if name in met:            # one lookup, no search
        print(name, "welcome back")
    else:
        print(name, "nice to meet you")
# cy welcome back
# zed nice to meet you
# ana welcome back`,
    },
    {
      caption: "Build a lookup once, ask many times",
      code: `seating = [("ana", 12), ("bo", 7), ("cy", 3)]

desk_of = {}
for name, desk in seating:
    desk_of[name] = desk       # key: what you will ask by

print(desk_of["bo"])           # 7
print(desk_of.get("zed"))      # None`,
    },
    {
      caption: "Remember as you go: first position",
      code: `words = ["tea", "milk", "tea", "jam", "milk"]

first_seen = {}
for i, word in enumerate(words):
    if word not in first_seen:     # look up before you save
        first_seen[word] = i

print(first_seen)           # {'tea': 0, 'milk': 1, 'jam': 3}
print(first_seen["jam"])    # 3`,
    },
  ],
  pitfalls: [
    "Choosing the wrong key. The key is what you will ask about later. To find a desk from a student's name, the name is the key and the desk is the value.",
    "Saving before you check. If you record an item and then ask whether it has been seen, the answer is always yes. Look up first, then save.",
    "Using a list as the memory. `x in seen_list` searches the whole list, which puts the slow inner loop straight back.",
    "Forgetting the memory cost. One pass is `O(n)` time, but the dictionary can grow to hold every item, so it is `O(n)` space too.",
  ],
  links: [
    { label: "Python tutorial: Dictionaries", href: "https://docs.python.org/3/tutorial/datastructures.html#dictionaries" },
    { label: "Python tutorial: Sets", href: "https://docs.python.org/3/tutorial/datastructures.html#sets" },
    { label: "Wikipedia: Hash table", href: "https://en.wikipedia.org/wiki/Hash_table" },
  ],
  film: () => {
    const film = new Film();
    const words = ["tea", "milk", "tea", "jam", "milk"];
    const list = (i: number) =>
      cells(words, { label: "words", index: true, pointers: { i }, tones: { ...tone(span(0, i - 1), "dim"), [i]: "lit" } });
    const memory = (entries: [string, number][], tones: Record<string, Tone> = {}) => dict(entries, { label: "first seen at", tones });
    film.add(
      "Five words arrive one at a time. The goal is to be able to say where any word first appeared, without searching the list again.",
      cells(words, { label: "words", index: true }),
      memory([]),
    );
    film.add("The word tea is not in the dictionary yet. Save it with its position, 0.", list(0), memory([["tea", 0]], { tea: "lit" }));
    film.add(
      "The word milk is new as well. Save it with position 1.",
      list(1),
      memory(
        [
          ["tea", 0],
          ["milk", 1],
        ],
        { milk: "lit" },
      ),
    );
    film.add(
      "Here is tea again. One lookup finds it in the dictionary, so its first position stays 0. There was no scanning back through the list.",
      list(2),
      memory(
        [
          ["tea", 0],
          ["milk", 1],
        ],
        { tea: "cool" },
      ),
    );
    film.add(
      "The word jam is new. Save it with position 3.",
      list(3),
      memory(
        [
          ["tea", 0],
          ["milk", 1],
          ["jam", 3],
        ],
        { jam: "lit" },
      ),
    );
    film.add(
      "The word milk is already there, so nothing changes.",
      list(4),
      memory(
        [
          ["tea", 0],
          ["milk", 1],
          ["jam", 3],
        ],
        { milk: "cool" },
      ),
    );
    film.add(
      "That was one pass over five words. The dictionary now holds three entries. The extra memory is the price of the speed.",
      cells(words, { label: "words", index: true, tones: tone(span(0, 4), "dim") }),
      memory([
        ["tea", 0],
        ["milk", 1],
        ["jam", 3],
      ]),
    );
    film.add(
      "From now on any question is a single lookup. Where did jam first appear? Position 3.",
      cells(words, { label: "words", index: true, tones: { ...tone(span(0, 4), "dim"), 3: "good" } }),
      memory(
        [
          ["tea", 0],
          ["milk", 1],
          ["jam", 3],
        ],
        { jam: "good" },
      ),
      text("jam first seen at", 3, "good"),
    );
    return film.frames;
  },
};

const twoPointers: Primer = {
  id: "two-pointers",
  title: "Two Pointers",
  group: "techniques",
  pattern: "twopointers",
  gist: "Two pointers means tracking two positions in one sequence and moving them by a rule, so a single pass does the work of a loop inside a loop.",
  body: `A pointer here is a variable that holds a position in a list. The two pointers technique keeps two of them and moves each one by a rule. It comes in two shapes.

**From both ends.** Put one pointer on the first item and one on the last, then walk them toward each other. This suits sorted data. At each step the two items tell you which pointer to move, and the item you step past is never needed again. Picture riders, sorted by weight, sharing boats that have a weight limit. Try the lightest with the heaviest. If they fit, both board. If not, the heaviest goes alone.

**Same direction.** Both pointers start at the front. One reads ahead through every item. The other trails behind and marks where the next item worth keeping goes. This tidies a sorted list in place, with no second list. You will hear it called fast and slow pointers. A close cousin puts one pointer in each of two sorted lists and always takes the smaller front item, which merges them.

Trying every pair is a loop inside a loop, \`O(n^2)\`. Here each pointer moves one way and never backs up, so together they take about \`n\` steps: \`O(n)\`, usually with \`O(1)\` extra space.

Look for it when the data is sorted or can be sorted first, or when the question treats the two ends of something alike.`,
  snippets: [
    {
      caption: "Both ends: riders sharing boats",
      code: `weights = [40, 50, 70, 80, 95]     # sorted, lightest first
limit = 130                        # per boat, two riders at most

light, heavy = 0, len(weights) - 1
boats = 0
while light <= heavy:
    if weights[light] + weights[heavy] <= limit:
        light += 1                 # the light rider fits as well
    heavy -= 1                     # the heavy rider always boards
    boats += 1
print(boats)                       # 3`,
    },
    {
      caption: "One pointer per list: merge guests",
      code: `a = ["ana", "cy", "eve"]           # both lists are sorted
b = ["bo", "dee", "fay"]

merged = []
i, j = 0, 0
while i < len(a) and j < len(b):
    if a[i] <= b[j]:               # take the smaller front item
        merged.append(a[i])
        i += 1
    else:
        merged.append(b[j])
        j += 1
merged += a[i:] + b[j:]            # one list ran out: add the rest
print(merged)   # ['ana', 'bo', 'cy', 'dee', 'eve', 'fay']`,
    },
    {
      caption: "Same direction: drop repeats in place",
      code: `temps = [61, 61, 64, 64, 64, 70, 72, 72]    # sorted

keep = 1                       # where the next new value goes
for read in range(1, len(temps)):
    if temps[read] != temps[keep - 1]:
        temps[keep] = temps[read]
        keep += 1
del temps[keep:]               # cut off the leftover tail
print(temps)                   # [61, 64, 70, 72]`,
    },
  ],
  pitfalls: [
    "Walking in from both ends on unsorted data. The rule for which pointer to move only holds when the items are in order. Sort first, and count the sort in your Big O.",
    "Picking the wrong loop condition. `while left < right` stops when the pointers meet. `while left <= right` also handles the one item left in the middle. Decide which the problem needs.",
    "A branch that moves neither pointer. Every trip around the loop has to move at least one of them, or the loop never ends.",
    "Dropping the leftovers in a merge. When one list runs out, the rest of the other list still has to be added.",
  ],
  links: [
    { label: "Python docs: Sorting techniques", href: "https://docs.python.org/3/howto/sorting.html" },
    { label: "Python docs: heapq.merge", href: "https://docs.python.org/3/library/heapq.html#heapq.merge" },
    { label: "Wikipedia: Merge algorithm", href: "https://en.wikipedia.org/wiki/Merge_algorithm" },
  ],
  film: () => {
    const film = new Film();
    const weights = [40, 50, 70, 80, 95];
    const riders = (light: number, heavy: number, tones: Record<number, Tone>) =>
      bars(weights, { label: "rider weights, lightest first", pointers: { light, heavy }, tones });
    film.add(
      "Five riders, sorted by weight. A boat takes at most two riders and at most 130 in weight. Put one pointer on the lightest rider and one on the heaviest.",
      riders(0, 4, { 0: "lit", 4: "lit" }),
      text("boat limit", 130),
      text("boats used", 0),
    );
    film.add(
      "Together they weigh 135, which is too much. If the heaviest rider cannot share with the lightest, they cannot share with anyone. They take a boat alone.",
      riders(0, 4, { 0: "lit", 4: "hot" }),
      text("40 + 95", 135, "hot"),
      text("boats used", 1),
    );
    film.add(
      "The heavy pointer steps inward to 80. The light pointer stays on 40, who is still waiting for a partner.",
      riders(0, 3, { 0: "lit", 3: "lit", 4: "dim" }),
      text("boat limit", 130),
      text("boats used", 1),
    );
    film.add(
      "Together they weigh 120, which fits. Both board the same boat, and both pointers step inward.",
      riders(0, 3, { 0: "good", 3: "good", 4: "dim" }),
      text("40 + 80", 120, "good"),
      text("boats used", 2),
    );
    film.add(
      "Now the pointers are on 50 and 70. Together they weigh 120, which fits. They share the third boat.",
      riders(1, 2, { 0: "dim", 1: "good", 2: "good", 3: "dim", 4: "dim" }),
      text("50 + 70", 120, "good"),
      text("boats used", 3),
    );
    film.add(
      "The pointers have crossed, so every rider is in a boat. Each pointer only ever moved inward. Five riders took three steps, with no need to try every possible pair.",
      riders(2, 1, tone(span(0, 4), "dim")),
      text("boats used", 3, "good"),
    );
    return film.frames;
  },
};

const slidingWindow: Primer = {
  id: "sliding-window",
  title: "Sliding Window",
  group: "techniques",
  pattern: "window",
  gist: "A sliding window is a run of neighboring items whose ends move along a list. You update it at the edges instead of recomputing it each time.",
  body: `Some questions ask about items that sit next to each other: the best three days in a row, the longest quiet spell. A window is such a run, marked by where it starts and where it ends. Sliding it means moving those two ends along the list.

The saving comes from the overlap. Slide a three-day window one day to the right and two of its days are the same as before. So do not add up all three again. Add the day that came in and subtract the day that dropped out. Each slide costs two steps however wide the window is, and the whole list takes \`O(n)\` instead of \`O(n * k)\`.

There are two kinds:

- **Fixed size.** The width is given, such as \`k\` scores in a row. Build the first window, then slide: add one item, remove one, compare with the best so far.
- **Changing size.** The width is what you are looking for, such as the longest run of days that stays within a budget. Move the right end forward one item at a time. Whenever the window breaks the rule, move the left end forward until it is fine again.

Look for the words "consecutive", "in a row", "contiguous", "subarray" or "substring", next to longest, shortest, best or a count.`,
  snippets: [
    {
      caption: "Fixed size: best 3 days in a row",
      code: `visitors = [12, 30, 18, 25, 40, 9]
k = 3

total = sum(visitors[:k])          # the first window
best = total
for i in range(k, len(visitors)):
    total += visitors[i]           # the day coming in
    total -= visitors[i - k]       # the day dropping out
    best = max(best, total)
print(best)                        # 83, from 18 + 25 + 40`,
    },
    {
      caption: "Fixed size: highest average of k",
      code: `scores = [70, 85, 90, 60, 95, 100, 65]
k = 4

total = sum(scores[:k])
best = total
for right in range(k, len(scores)):
    total += scores[right] - scores[right - k]
    best = max(best, total)
print(best / k)        # 86.25, divide once at the end`,
    },
    {
      caption: "Changing size: longest run in budget",
      code: `spend = [20, 35, 10, 5, 10, 40, 15]   # per day
budget = 60

best = 0
total = 0
left = 0
for right in range(len(spend)):
    total += spend[right]             # grow on the right
    while total > budget:
        total -= spend[left]          # shrink from the left
        left += 1
    best = max(best, right - left + 1)
print(best)                           # 4 days: 35, 10, 5, 10`,
    },
  ],
  pitfalls: [
    "Recomputing the window. Calling `sum()` on a slice inside the loop puts the cost back to `O(n * k)`. Update a running total at the two edges instead.",
    "Being off by one. A window that ends at index `i` and is `k` wide has lost the item at `i - k`. A window from `left` to `right` holds `right - left + 1` items.",
    "Growing and shrinking a sum that includes negative numbers. Shrinking is only sure to lower the total when every item is zero or more.",
    "Measuring before the window is valid again. Shrink first, then compare its length with the best so far.",
  ],
  links: [
    { label: "Python docs: itertools recipes (sliding_window)", href: "https://docs.python.org/3/library/itertools.html#itertools-recipes" },
    { label: "Python docs: deque recipes (moving average)", href: "https://docs.python.org/3/library/collections.html#deque-recipes" },
    { label: "Wikipedia: Moving average", href: "https://en.wikipedia.org/wiki/Moving_average" },
  ],
  film: () => {
    const film = new Film();
    const visitors = [12, 30, 18, 25, 40, 9];
    const days = (tones: Record<number, Tone>) => cells(visitors, { label: "visitors per day", tones });
    film.add(
      "Six days of visitor counts. Which three days in a row were the busiest? Start with the first three days and add them up: 60.",
      days(tone(span(0, 2), "lit")),
      text("window total", 60),
      text("best so far", 60),
    );
    film.add(
      "Slide the window one day to the right. Two of its days have not changed, so do not add them again. Add the 25 that came in and subtract the 12 that dropped out: 73.",
      days({ 0: "hot", 1: "cool", 2: "cool", 3: "lit" }),
      text("window total", 73),
      text("best so far", 73, "good"),
    );
    film.add(
      "Slide again. Add 40, subtract 30. The total is 83, a new best.",
      days({ 0: "dim", 1: "hot", 2: "cool", 3: "cool", 4: "lit" }),
      text("window total", 83),
      text("best so far", 83, "good"),
    );
    film.add(
      "Slide again. Add 9, subtract 18. The total falls to 74, so the best stays at 83.",
      days({ 0: "dim", 1: "dim", 2: "hot", 3: "cool", 4: "cool", 5: "lit" }),
      text("window total", 74),
      text("best so far", 83),
    );
    film.add(
      "The busiest three days in a row had 83 visitors. Every slide cost two steps, and it would still cost two if the window were 300 days wide.",
      days({ 0: "dim", 1: "dim", 2: "good", 3: "good", 4: "good", 5: "dim" }),
      text("best", 83, "good"),
    );

    const spend = [20, 35, 10, 5, 10, 40, 15];
    const ledger = (left: number, right: number, inside: Tone) =>
      cells(spend, {
        label: "spent per day",
        pointers: { left, right },
        tones: { ...tone(span(0, left - 1), "dim"), ...tone(span(left, right), inside) },
      });
    film.add(
      "A window can also change size. This is spending per day, with a budget of 60. What is the longest run of days that stays within it? Grow the window to the right: 20 plus 35 is 55.",
      ledger(0, 1, "cool"),
      text("window total", 55),
      text("budget", 60),
      text("longest run", 2),
    );
    film.add(
      "Take in the next day. The total is 65, which is over the budget, so the window has to shrink.",
      ledger(0, 2, "hot"),
      text("window total", 65, "hot"),
      text("budget", 60),
      text("longest run", 2),
    );
    film.add(
      "Shrink from the left. Letting go of the 20 brings the total down to 45, which fits.",
      ledger(1, 2, "cool"),
      text("window total", 45),
      text("budget", 60),
      text("longest run", 2),
    );
    film.add(
      "Grow again. Taking in 5 and then 10 makes exactly 60. That is four days in a row, the longest run so far.",
      ledger(1, 4, "good"),
      text("window total", 60),
      text("budget", 60),
      text("longest run", 4, "good"),
    );
    film.add(
      "Taking in 40 makes 100. Shrink from the left until it fits: let go of 35, then 10, and the total is 55.",
      ledger(3, 5, "cool"),
      text("window total", 55),
      text("budget", 60),
      text("longest run", 4),
    );
    film.add(
      "The last day makes 70, so let go of 5 and 10 to reach 55. The list is finished and the longest run is four days. Each end only ever moved forward, so this was one pass.",
      ledger(5, 6, "cool"),
      text("window total", 55),
      text("budget", 60),
      text("longest run", 4, "good"),
    );
    return film.frames;
  },
};

const binarySearch: Primer = {
  id: "binary-search",
  title: "Binary Search",
  group: "techniques",
  pattern: "binarysearch",
  gist: "Binary search finds a place in sorted data by looking at the middle and discarding the half that cannot hold the answer, again and again.",
  body: `Think of a guessing game. I pick a number from 1 to 100 and answer each guess with "too low" or "too high". Guessing 1, 2, 3 in order could take 100 tries. Guessing the middle every time never takes more than 7, because each answer rules out half of what is left.

Binary search is that game played on sorted data. Keep two markers, \`lo\` and \`hi\`, around the part that could still hold the answer. Look at the middle position, \`mid\`. One comparison says which half to keep, so move \`lo\` or \`hi\` past \`mid\` and repeat. You may also hear it called bisection.

Halving shrinks things quickly. A list of 100,000 items needs about 17 looks, and a million needs about 20. That slow growth is \`O(log n)\`.

It depends on the data being sorted. Order is what lets one look rule out a whole half.

The same idea works on answers as well as lists. Say you want the smallest speed that still arrives on time. Every speed above the answer works and every speed below it fails. So try a middle speed, test it, and halve the range of speeds.

For sorted lists, Python's \`bisect\` module does the halving for you and returns the position where a value belongs.`,
  snippets: [
    {
      caption: "Midpoints in the guessing game",
      code: `lo, hi = 1, 100             # the range still possible
mid = (lo + hi) // 2
print(mid)                  # 50

lo = mid + 1                # reply "too low": drop 1 to 50
mid = (lo + hi) // 2
print(lo, hi, mid)          # 51 100 75

hi = mid - 1                # reply "too high": drop 75 to 100
mid = (lo + hi) // 2
print(lo, hi, mid)          # 51 74 62`,
    },
    {
      caption: "How many halvings for 100,000 items",
      code: `import math

left = 100000
looks = 0
while left > 1:
    left = (left + 1) // 2      # keep half, rounded up
    looks += 1
print(looks)                            # 17
print(math.ceil(math.log2(100000)))     # 17, the same count`,
    },
    {
      caption: "bisect: where does a value belong",
      code: `from bisect import bisect_left, bisect_right, insort

scores = [55, 60, 60, 60, 72, 88]    # must be sorted
print(bisect_left(scores, 60))       # 1, the first 60
print(bisect_right(scores, 60))      # 4, one past the last 60
print(bisect_left(scores, 70))       # 4, where 70 would go

insort(scores, 70)                   # put 70 in its place
print(scores)                        # [55, 60, 60, 60, 70, 72, 88]`,
    },
    {
      caption: "Searching a range of answers",
      code: `from bisect import bisect_left

def on_time(speed):
    return 120 / speed <= 2.5     # 120 km in 2.5 hours or less

speeds = range(1, 201)            # no, no, ... no, yes, yes, ...
first_yes = bisect_left(speeds, True, key=on_time)
print(speeds[first_yes])          # 48, the slowest that works`,
    },
  ],
  pitfalls: [
    "Searching data that is not sorted. Binary search raises no error on unsorted data. It quietly returns the wrong place. Sort first, or search another way.",
    "A loop that never ends. If `lo` or `hi` is set to `mid` when it should move past it, a range of two items can stop shrinking. Trace a two-item range by hand.",
    "Mixing up `bisect_left` and `bisect_right`. They differ only when the value is already present: left lands before the equal items, right lands after them.",
    "Reading the result of `bisect` as proof the value is there. It says where the value would go, whether or not the list contains it.",
  ],
  links: [
    { label: "Python docs: bisect", href: "https://docs.python.org/3/library/bisect.html" },
    { label: "Wikipedia: Binary search", href: "https://en.wikipedia.org/wiki/Binary_search" },
  ],
  film: () => {
    const film = new Film();
    const rows: number[][] = [];
    for (let r = 0; r < 10; r++) rows.push(span(r * 10 + 1, r * 10 + 10));
    // The board of 1 to 100. Numbers outside lo..hi are ruled out; `guess` is the number just asked about.
    const board = (lo: number, hi: number, guess?: number, guessTone: Tone = "lit") => {
      const tones: Record<string, Tone> = {};
      for (let n = 1; n <= 100; n++) {
        const key = `${Math.floor((n - 1) / 10)},${(n - 1) % 10}`;
        if (n === guess) tones[key] = guessTone;
        else if (n < lo || n > hi) tones[key] = "dim";
      }
      return grid(rows, { label: "numbers 1 to 100", tones });
    };
    film.add(
      "I am thinking of a number from 1 to 100. After each guess I will say too low, too high or correct. Right now all 100 numbers are possible.",
      board(1, 100),
      text("still possible", "1 to 100"),
    );
    film.add(
      "Guess the middle: 50. Too low. That one reply rules out every number from 1 to 50.",
      board(51, 100, 50),
      text("guess", 50, "lit"),
      text("reply", "too low", "hot"),
      text("still possible", "51 to 100"),
    );
    film.add(
      "The middle of 51 to 100 is 75. Too high. Now 75 and everything above it is ruled out.",
      board(51, 74, 75),
      text("guess", 75, "lit"),
      text("reply", "too high", "hot"),
      text("still possible", "51 to 74"),
    );
    film.add(
      "The middle of 51 to 74 is 62. Too low. Twelve numbers are left.",
      board(63, 74, 62),
      text("guess", 62, "lit"),
      text("reply", "too low", "hot"),
      text("still possible", "63 to 74"),
    );
    film.add(
      "The middle of 63 to 74 is 68. Too low. Six numbers are left.",
      board(69, 74, 68),
      text("guess", 68, "lit"),
      text("reply", "too low", "hot"),
      text("still possible", "69 to 74"),
    );
    film.add(
      "The middle of 69 to 74 is 71. Correct.",
      board(71, 71, 71, "good"),
      text("guess", 71, "good"),
      text("reply", "correct", "good"),
    );
    film.add(
      "Five guesses. Counting up from 1 would have taken 71. Each reply cut what was left roughly in half: 100, 50, 24, 12, 6. A sorted list is searched the same way, with its middle item as the guess.",
      board(71, 71, 71, "good"),
      text("guesses used", 5, "good"),
      text("numbers left after each reply", "50, 24, 12, 6, found"),
    );
    return film.frames;
  },
};

// In order: big-o, recursion, hashing, two-pointers, sliding-window, binary-search.
export const techniquesCore: Primer[] = [bigO, recursion, hashing, twoPointers, slidingWindow, binarySearch];
