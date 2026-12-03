import { Film, cells, dict, grid, span, text, tone } from "@/lib/viz";
import { inOrder } from "./ids";
import { structuresMore } from "./structures-more";
import type { Primer } from "./types";

const dicts: Primer = {
  id: "dicts",
  title: "Dictionaries",
  group: "structures",
  gist: "A dictionary stores pairs: hand it a key and it gives back the value saved under that key, without searching.",
  body: `A list answers "what is at position 3?". A dictionary answers "what is saved under this name?". You choose the keys: words, numbers, anything that cannot change. Other languages call the same thing a hash map or a hash table.

Looking a key up takes about the same time whether the dictionary holds ten pairs or ten million. That is the reason to reach for one. Finding something in a list means checking items one at a time. A dictionary goes straight to it.

- Each key appears once. Saving to a key that already exists replaces the old value.
- \`key in d\` asks whether a key is present, and it is as fast as a lookup.
- Looping over a dictionary gives you its keys, in the order they were added.`,
  snippets: [
    {
      caption: "Create, read, write",
      code: `ages = {"ana": 31, "bo": 27}
ages["cy"] = 40         # add a pair
ages["bo"] = 28         # replace a value
print(ages["ana"])      # 31
print("dee" in ages)    # False`,
    },
    {
      caption: "Tally votes",
      code: `votes = ["tea", "coffee", "tea", "water", "tea"]
tally = {}
for drink in votes:
    tally[drink] = tally.get(drink, 0) + 1
print(tally)            # {'tea': 3, 'coffee': 1, 'water': 1}`,
    },
    {
      caption: "Loop over the pairs",
      code: `stock = {"apples": 4, "pears": 0}
for name, amount in stock.items():
    print(name, amount)`,
    },
  ],
  pitfalls: [
    "Reading a key that is not there raises `KeyError`. Check with `in` first, or use `d.get(key, default)`.",
    "Keys have to be values that cannot change. Strings, numbers and tuples work. Lists do not.",
    "`x in some_list` reads the same as `x in some_dict`, but on a long list it is far slower because the list is searched item by item.",
  ],
  links: [
    { label: "Python tutorial: Dictionaries", href: "https://docs.python.org/3/tutorial/datastructures.html#dictionaries" },
    { label: "Python reference: dict", href: "https://docs.python.org/3/library/stdtypes.html#typesmapping" },
  ],
  film: () => {
    const film = new Film();
    film.add("A dictionary starts out empty.", dict([], { label: "ages" }));
    film.add("Save 31 under the key ana.", dict([["ana", 31]], { label: "ages", tones: { ana: "lit" } }));
    film.add(
      "Save 27 under bo. Every key gets a slot of its own.",
      dict(
        [
          ["ana", 31],
          ["bo", 27],
        ],
        { label: "ages", tones: { bo: "lit" } },
      ),
    );
    film.add(
      "Ask for bo. The dictionary goes straight to that slot. Nothing else is looked at.",
      dict(
        [
          ["ana", 31],
          ["bo", 27],
        ],
        { label: "ages", tones: { bo: "good" } },
      ),
      text("ages[bo]", 27, "good"),
    );
    film.add(
      "Save 28 under bo. The key is already there, so the old value is replaced.",
      dict(
        [
          ["ana", 31],
          ["bo", 28],
        ],
        { label: "ages", tones: { bo: "lit" } },
      ),
    );
    film.add(
      "Ask whether dee is a key. It is not, so the answer is False, and that check was just as fast.",
      dict(
        [
          ["ana", 31],
          ["bo", 28],
        ],
        { label: "ages" },
      ),
      text("dee in ages", "False", "hot"),
    );
    return film.frames;
  },
};

const sets: Primer = {
  id: "sets",
  title: "Sets",
  group: "structures",
  gist: "A set is a collection with no repeats and no order, built so that asking whether a value is in it takes one step.",
  body: `A list keeps everything you give it, in order, repeats and all. A set keeps one copy of each value and no order. In return it answers one question very fast: is this value in here? The check takes about the same time whether the set holds five values or five million, which is written \`O(1)\`. A list has to be searched item by item.

A set works like a dictionary that has keys and no values. Other languages call it a hash set.

Reach for one when you care whether a value is present, not where it sits or how many times it turned up. Is this name on the guest list? Has this room been visited? Which hobbies do two friends share?

- \`s.add(x)\` puts a value in. Adding one that is already there changes nothing.
- \`s.discard(x)\` takes a value out, and does nothing if it was never there.
- \`set(some_list)\` builds a set from a list. Repeats collapse into one.
- \`a | b\` is everything in either set, \`a & b\` is what both hold, and \`a - b\` is what \`a\` holds that \`b\` does not.
- Only values that cannot change can go in: numbers, strings, tuples. Lists cannot.`,
  snippets: [
    {
      caption: "Check, add, remove",
      code: `guests = {"ana", "bo", "cy"}
print("bo" in guests)       # True
print("zed" in guests)      # False
guests.add("dee")
guests.add("bo")            # already in, nothing changes
guests.discard("cy")
print(len(guests))          # 3
print(sorted(guests))       # ['ana', 'bo', 'dee']`,
    },
    {
      caption: "Build a set from a list",
      code: `walked = ["hall", "kitchen", "hall", "study", "kitchen"]
rooms = set(walked)
print(sorted(rooms))        # ['hall', 'kitchen', 'study']
print("attic" in rooms)     # False
empty = set()               # {} would make a dictionary
print(len(empty))           # 0`,
    },
    {
      caption: "Compare two sets",
      code: `ana = {"chess", "hiking", "baking"}
bo = {"baking", "chess", "surfing"}
print(sorted(ana & bo))     # ['baking', 'chess']
print(sorted(ana - bo))     # ['hiking']
print(sorted(ana | bo))
# ['baking', 'chess', 'hiking', 'surfing']`,
    },
    {
      caption: "What can go in a set",
      code: `spots = set()
spots.add((2, 3))           # a tuple can go in
print((2, 3) in spots)      # True
try:
    spots.add([2, 3])       # a list cannot
except TypeError:
    print("TypeError")      # TypeError`,
    },
  ],
  pitfalls: [
    "`{}` makes an empty dictionary, not an empty set. Write `set()` for an empty set.",
    "A set has no positions, so `s[0]` raises `TypeError`. Printing a set can show its values in any order. Use `sorted(s)` when the order matters.",
    "`s.remove(x)` raises `KeyError` when `x` is not in the set. `s.discard(x)` does not.",
    "Lists and dictionaries cannot go in a set because they can change. Turn a list into a tuple first: `s.add(tuple(pair))`.",
  ],
  links: [
    { label: "Python tutorial: Sets", href: "https://docs.python.org/3/tutorial/datastructures.html#sets" },
    { label: "Python reference: set", href: "https://docs.python.org/3/library/stdtypes.html#types-set" },
    { label: "Wikipedia: Set (data type)", href: "https://en.wikipedia.org/wiki/Set_(abstract_data_type)" },
  ],
  film: () => {
    const film = new Film();
    const label = "guests";
    const ana = ["chess", "hiking", "baking"];
    const bo = ["baking", "chess", "surfing"];
    film.add(
      "A set of guests for a party. Each name is in it once. The names are drawn in a row here, but a set keeps no order.",
      cells(["ana", "bo", "cy"], { label }),
    );
    film.add(
      "Bo arrives at the door. Is bo in the set? The set goes straight to the answer. It does not read through the other names.",
      cells(["ana", "bo", "cy"], { label, tones: { 1: "good" } }),
      text("bo in guests", "True", "good"),
    );
    film.add(
      "Zed arrives. Zed is not in the set, and finding that out is as quick as finding bo was.",
      cells(["ana", "bo", "cy"], { label }),
      text("zed in guests", "False", "hot"),
    );
    film.add(
      "Add dee. The set now holds four names.",
      cells(["ana", "bo", "cy", "dee"], { label, tones: { 3: "lit" } }),
      text("size", 4),
    );
    film.add(
      "Add bo a second time. Bo is already in, so nothing changes. A set never holds a repeat.",
      cells(["ana", "bo", "cy", "dee"], { label, tones: { 1: "cool" } }),
      text("size", 4),
    );
    film.add(
      "Discard cy. That name leaves the set and the others stay.",
      cells(["ana", "bo", "dee"], { label }),
      text("discarded", "cy", "dim"),
      text("size", 3),
    );
    film.add(
      "Two sets can be compared with each other. Here are the hobbies of two friends.",
      cells(ana, { label: "ana" }),
      cells(bo, { label: "bo" }),
    );
    film.add(
      "Which hobbies are in both sets? Chess and baking. This is called the intersection.",
      cells(ana, { label: "ana", tones: { 0: "good", 2: "good" } }),
      cells(bo, { label: "bo", tones: { 0: "good", 1: "good" } }),
      cells(["baking", "chess"], { label: "ana & bo", tones: tone([0, 1], "good") }),
    );
    film.add(
      "Which hobbies does ana have that bo does not? Only hiking. This is called the difference.",
      cells(ana, { label: "ana", tones: { 0: "dim", 1: "lit", 2: "dim" } }),
      cells(bo, { label: "bo" }),
      cells(["hiking"], { label: "ana - bo", tones: { 0: "lit" } }),
    );
    film.add(
      "Put the two sets together and each hobby is kept once: four hobbies, not six. This is called the union.",
      cells(ana, { label: "ana" }),
      cells(bo, { label: "bo" }),
      cells(["baking", "chess", "hiking", "surfing"], { label: "ana | bo", tones: tone(span(0, 3), "cool") }),
    );
    return film.frames;
  },
};

const stacks: Primer = {
  id: "stacks",
  title: "Stacks",
  group: "structures",
  gist: "A stack is a pile: you add to the top and take from the top, so the last thing in is the first thing out.",
  body: `Picture a pile of plates. You put a clean plate on top, and when you need one you take the top one. You never pull from the middle. That rule is called last in, first out, or LIFO, and anything that follows it is a stack.

Python has no separate stack type because a list already does the job. Treat the end of the list as the top:

- \`stack.append(x)\` puts a value on top. This is called a push.
- \`stack.pop()\` takes the top value off and hands it to you.
- \`stack[-1]\` looks at the top value and leaves it there. This is called a peek.

All three take the same short time however tall the stack is, which is written \`O(1)\`.

Stacks turn up wherever the newest thing has to be dealt with first. An editor keeps your changes on a stack, so undo removes the latest one. A browser keeps the pages you came through, so the back button returns to the latest one. Python keeps a stack of the functions that are running: each call goes on top and comes off when it returns.

A sign that a stack fits: you are working through items in order, and now and then you need to go back to the most recent one you set aside.`,
  snippets: [
    {
      caption: "Push, peek, pop",
      code: `plates = []
plates.append("blue")       # push
plates.append("green")
plates.append("red")
print(plates[-1])           # red    (peek at the top)
print(plates.pop())         # red    (take the top off)
print(plates.pop())         # green
print(plates)               # ['blue']`,
    },
    {
      caption: "Undo history",
      code: `price = 10
history = []
for change in [5, -3, 20]:
    history.append(price)   # remember the old value
    price += change
print(price)                # 32
price = history.pop()       # undo the latest change
print(price)                # 12
price = history.pop()       # undo the one before that
print(price)                # 15`,
    },
    {
      caption: "The back button",
      code: `trail = ["home", "news"]
trail.append("sport")       # follow a link
print(trail[-1])            # sport  (the page on screen)
trail.pop()                 # press back
print(trail[-1])            # news
trail.pop()
print(trail[-1])            # home`,
    },
    {
      caption: "Check before you pop",
      code: `stack = []
if stack:                   # an empty list counts as False
    print(stack.pop())
else:
    print("nothing to pop") # nothing to pop`,
    },
  ],
  pitfalls: [
    "`stack.pop()` and `stack[-1]` both raise `IndexError` on an empty list. Check `if stack:` first.",
    "`stack.pop(0)` takes from the bottom, not the top, and it is slow because every other item has to shift along. The top is the end of the list.",
    "`stack[-1]` only looks. `stack.pop()` removes. Mixing them up leaves an item on the stack that should have gone, or loses one you still needed.",
    "Python's own call stack has a limit. A function that calls itself too many times raises `RecursionError`. A list used as a stack has no such limit.",
  ],
  links: [
    { label: "Python tutorial: Using lists as stacks", href: "https://docs.python.org/3/tutorial/datastructures.html#using-lists-as-stacks" },
    { label: "Wikipedia: Stack", href: "https://en.wikipedia.org/wiki/Stack_(abstract_data_type)" },
  ],
  film: () => {
    const film = new Film();
    const label = "pages visited, newest on the right";
    const pile = (pages: string[], at: "lit" | "cool" | "good" | undefined = undefined) =>
      cells(pages, { label, pointers: { top: pages.length - 1 }, tones: at ? { [pages.length - 1]: at } : {} });
    film.add(
      "A browser remembers the pages you came through as a stack. It starts empty. Things go on at the top and come off at the top.",
      cells([], { label }),
    );
    film.add("Open the home page. It goes on the stack. This is called a push.", pile(["home"], "lit"));
    film.add("Click through to news. It goes on top of home.", pile(["home", "news"], "lit"));
    film.add("Click through to sport. The newest page is always the top one.", pile(["home", "news", "sport"], "lit"));
    film.add(
      "Peek: look at the top without taking it off. That is the page on screen right now.",
      pile(["home", "news", "sport"], "cool"),
      text("top", "sport", "cool"),
    );
    film.add(
      "Press back. The top page is popped off. Sport was the last one in, so it is the first one out.",
      pile(["home", "news"]),
      text("popped", "sport", "lit"),
    );
    film.add(
      "Press back again. News comes off. Home is the only page left.",
      pile(["home"]),
      text("popped", "news", "lit"),
    );
    film.add(
      "Follow a link to weather. A new page still goes on top, above whatever is left.",
      pile(["home", "weather"], "lit"),
    );
    film.add(
      "Pushing, peeking and popping only touch the top. Nothing below it is moved or looked at, so each step is quick however tall the stack is.",
      cells(["home", "weather"], { label, pointers: { top: 1 }, tones: { 0: "dim", 1: "good" } }),
    );
    return film.frames;
  },
  pattern: "stack",
};

const queues: Primer = {
  id: "queues",
  title: "Queues and Deques",
  group: "structures",
  gist: "A queue is a line: new items join at the back and leave from the front, so the first one in is the first one out.",
  body: `A queue works like the line at a bakery. New customers join at the back, and the person at the front is served next. Nobody jumps ahead. That rule is called first in, first out, or FIFO.

You could use a list: \`append\` to join at the back and \`pop(0)\` to leave from the front. It works, but \`pop(0)\` is slow. A list is one unbroken row, so when the front item leaves, every item behind it has to shuffle forward one place. The cost grows with the length of the list, which is written \`O(n)\`.

Python's answer is \`deque\` from the \`collections\` module. The name is short for double-ended queue and is said "deck". It is quick at both ends:

- \`append(x)\` and \`pop()\` add and remove at the right end.
- \`appendleft(x)\` and \`popleft()\` add and remove at the left end.

All four take the same short time whatever the length, \`O(1)\`. For a plain queue, use \`append\` and \`popleft\`.

A deque can also be given a \`maxlen\`. Once it is full, adding at one end pushes the oldest item off the other end. That suits "keep the last three songs played".

Reach for a queue when things must be handled in the order they arrived: print jobs, customers, tasks waiting their turn.`,
  snippets: [
    {
      caption: "A bakery line",
      code: `from collections import deque

line = deque(["ana", "bo"])
line.append("cy")           # joins at the back
print(line.popleft())       # ana   (served first)
print(line.popleft())       # bo
print(line)                 # deque(['cy'])
print(len(line))            # 1`,
    },
    {
      caption: "Both ends are open",
      code: `from collections import deque

jobs = deque(["report", "photo"])
jobs.appendleft("urgent")   # jumps to the front
jobs.append("poster")       # joins at the back
print(jobs[0], jobs[-1])    # urgent poster
print(jobs.pop())           # poster  (leaves from the back)
print(jobs.popleft())       # urgent  (leaves from the front)
print(list(jobs))           # ['report', 'photo']`,
    },
    {
      caption: "Keep only the newest few",
      code: `from collections import deque

recent = deque(maxlen=3)
for song in ["intro", "blue", "rain", "dawn", "home"]:
    recent.append(song)     # a full deque drops its oldest
print(list(recent))         # ['rain', 'dawn', 'home']`,
    },
    {
      caption: "Serve everyone in order",
      code: `from collections import deque

queue = deque(["scan", "copy", "print"])
while queue:                # an empty deque counts as False
    job = queue.popleft()
    print("doing", job)
# doing scan
# doing copy
# doing print`,
    },
  ],
  pitfalls: [
    "`some_list.pop(0)` works but gets slower as the list grows, because everything behind the front shifts along. Use a deque and `popleft()`.",
    "`deque` is not built in. Without `from collections import deque` at the top you get `NameError`.",
    "`pop()` takes from the right end, which is the newest item. For first in, first out you want `popleft()`. The wrong one quietly turns your queue into a stack.",
    "`popleft()` and `pop()` raise `IndexError` on an empty deque. Loop with `while queue:` or check `if queue:` first.",
  ],
  links: [
    { label: "Python reference: collections.deque", href: "https://docs.python.org/3/library/collections.html#collections.deque" },
    { label: "Python tutorial: Using lists as queues", href: "https://docs.python.org/3/tutorial/datastructures.html#using-lists-as-queues" },
    { label: "Wikipedia: Queue", href: "https://en.wikipedia.org/wiki/Queue_(abstract_data_type)" },
  ],
  film: () => {
    const film = new Film();
    const label = "line: front on the left, back on the right";
    film.add(
      "A line at a bakery. Ana came first and stands at the front. New people join at the back.",
      cells(["ana", "bo", "cy"], { label, pointers: { front: 0, back: 2 } }),
    );
    film.add(
      "Dee arrives and joins at the back.",
      cells(["ana", "bo", "cy", "dee"], { label, pointers: { front: 0, back: 3 }, tones: { 3: "lit" } }),
    );
    film.add(
      "The baker serves the front of the line. Ana was first in, so ana is first out.",
      cells(["bo", "cy", "dee"], { label, pointers: { front: 0, back: 2 } }),
      text("served", "ana", "good"),
    );
    film.add(
      "Why not a plain list? When ana leaves the front of a list, every person behind has to shuffle forward one place. The longer the line, the more shuffling.",
      cells(["ana", "bo", "cy", "dee"], { label: "a list, before", index: true, tones: { 0: "dim" } }),
      cells(["bo", "cy", "dee"], { label: "a list, after: three people moved", index: true, tones: tone([0, 1, 2], "hot") }),
    );
    film.add(
      "A deque does not shuffle. The front marker moves along to bo and everyone else stays where they are.",
      cells(["bo", "cy", "dee"], { label: "a deque: nobody moved", pointers: { front: 0, back: 2 }, tones: { 0: "lit" } }),
    );
    film.add(
      "Bo is served next. Still first in, first out.",
      cells(["cy", "dee"], { label, pointers: { front: 0, back: 1 } }),
      text("served", "bo", "good"),
    );
    film.add(
      "A deque is open at both ends. Dee gets tired of waiting and leaves from the back.",
      cells(["cy"], { label, pointers: { front: 0, back: 0 } }),
      text("left from the back", "dee", "hot"),
    );
    film.add(
      "Ana comes back with the wrong order and is let in at the front, ahead of cy.",
      cells(["ana", "cy"], { label, pointers: { front: 0, back: 1 }, tones: { 0: "lit" } }),
    );
    film.add(
      "A deque can have a size limit. This one keeps the three newest orders and it is full.",
      cells(["tea", "bun", "pie"], { label: "last three orders, newest on the right" }),
    );
    film.add(
      "A fourth order is added on the right. There is no room, so the oldest order drops off the left.",
      cells(["bun", "pie", "jam"], { label: "last three orders, newest on the right", tones: { 2: "lit" } }),
      text("dropped", "tea", "dim"),
    );
    return film.frames;
  },
};

const heaps: Primer = {
  id: "heaps",
  title: "Heaps",
  group: "structures",
  gist: "A heap is a list arranged so the smallest item is always at the front, ready to take, without sorting the whole list.",
  body: `Sometimes you do not need everything in order. You only need the smallest item, again and again, while new items keep arriving. An emergency room works this way: the most urgent patient is seen next, whoever walked in first. Sorting the whole waiting room after every arrival would be wasted work.

A heap is a list kept in a loose order with one promise: the smallest item sits at position 0. Python's \`heapq\` module keeps that promise on an ordinary list. A heap used like this is often called a priority queue.

- \`heapq.heappush(heap, x)\` adds an item.
- \`heapq.heappop(heap)\` removes the smallest item and hands it to you.
- \`heap[0]\` looks at the smallest and leaves it there.
- \`heapq.heapify(items)\` rearranges an existing list into a heap.

A push or a pop does a little tidying, and the amount grows slowly: about 20 steps for a million items. That is written \`O(log n)\`.

\`heapq\` is smallest-first, which is called a min-heap. To take the largest first, push each number negated and flip the sign back when it comes out. To rank by one thing and carry another, push tuples such as \`(urgency, name)\`. Tuples are compared by their first part.

For a one-off answer such as "the three cheapest", \`heapq.nsmallest(3, items)\` and \`heapq.nlargest(3, items)\` do it in one call.

This game files deques under the same heading as heaps. A deque is a different tool, a queue open at both ends, and it is covered on the Queues and Deques page.`,
  snippets: [
    {
      caption: "Push, peek, pop the smallest",
      code: `import heapq

fares = []
for price in [420, 180, 310, 95, 260]:
    heapq.heappush(fares, price)
print(fares[0])             # 95   (cheapest, still in the heap)
print(heapq.heappop(fares)) # 95
print(heapq.heappop(fares)) # 180
print(len(fares))           # 3`,
    },
    {
      caption: "Turn a list into a heap",
      code: `import heapq

waits = [40, 15, 30, 5, 25]
heapq.heapify(waits)        # rearranged in place
print(waits[0])             # 5
print(heapq.nsmallest(2, waits))    # [5, 15]
print(heapq.nlargest(2, waits))     # [40, 30]`,
    },
    {
      caption: "Rank by a number, carry a name",
      code: `import heapq

room = []
heapq.heappush(room, (3, "sprained ankle"))
heapq.heappush(room, (1, "chest pain"))
heapq.heappush(room, (2, "deep cut"))
urgency, case = heapq.heappop(room)
print(urgency, case)        # 1 chest pain
print(room[0])              # (2, 'deep cut')`,
    },
    {
      caption: "Largest first with negatives",
      code: `import heapq

heap = []
for score in [72, 95, 88]:
    heapq.heappush(heap, -score)    # store the negative
print(-heapq.heappop(heap)) # 95
print(-heapq.heappop(heap)) # 88`,
    },
  ],
  pitfalls: [
    "Only `heap[0]` is promised to be the smallest. The rest of the list is not sorted, so `heap[1]` is not always the second smallest and a loop over the heap is not in order.",
    "`heap.append(x)` skips the tidying and breaks the promise. Add with `heapq.heappush` and remove with `heapq.heappop`, every time.",
    "`heapq.heapify(items)` changes the list in place and returns `None`. Writing `heap = heapq.heapify(items)` leaves `heap` as `None`.",
    "When two tuples tie on their first part, Python compares the next part. If that part cannot be compared, such as two dictionaries, you get `TypeError`.",
  ],
  links: [
    { label: "Python reference: heapq", href: "https://docs.python.org/3/library/heapq.html" },
    { label: "Wikipedia: Heap", href: "https://en.wikipedia.org/wiki/Heap_(data_structure)" },
    { label: "Wikipedia: Priority queue", href: "https://en.wikipedia.org/wiki/Priority_queue" },
  ],
  film: () => {
    const film = new Film();
    const label = "heap: urgency numbers, smallest at the front";
    film.add(
      "An emergency room gives each patient an urgency number. 1 is the most urgent. The heap of waiting patients starts empty.",
      cells([], { label }),
    );
    film.add(
      "A patient with urgency 5 arrives. Alone in the heap, 5 is at the front.",
      cells([5], { label, tones: { 0: "lit" }, pointers: { next: 0 } }),
    );
    film.add(
      "A 3 arrives. It is smaller than 5, so the two swap and 3 takes the front.",
      cells([3, 5], { label, tones: { 0: "lit" }, pointers: { next: 0 } }),
    );
    film.add(
      "An 8 arrives. It is not smaller than the front, so it stays at the back and the front does not change.",
      cells([3, 5, 8], { label, tones: { 0: "good", 2: "lit" }, pointers: { next: 0 } }),
    );
    film.add(
      "A 1 arrives and reaches the front in two swaps. Look at the rest: 3, 8, 5 is not in sorted order. A heap only promises the front.",
      cells([1, 3, 8, 5], { label, tones: { 0: "lit" }, pointers: { next: 0 } }),
    );
    film.add(
      "A 4 arrives. It is checked against one number ahead of it, the 3, and stays at the back. The front is still the smallest.",
      cells([1, 3, 8, 5, 4], { label, tones: { 0: "good", 4: "lit" }, pointers: { next: 0 } }),
    );
    film.add(
      "Peek at the front to see who is next. Nothing is removed, and no searching is needed.",
      cells([1, 3, 8, 5, 4], { label, tones: { 0: "cool" }, pointers: { next: 0 } }),
      text("next", 1, "cool"),
    );
    film.add(
      "Pop: the doctor takes the patient at the front. The heap tidies itself with a couple of swaps and the next smallest, 3, comes forward.",
      cells([3, 4, 8, 5], { label, tones: { 0: "good" }, pointers: { next: 0 } }),
      text("seen so far", "1", "dim"),
    );
    film.add(
      "Pop again. 3 leaves and 4 comes forward. Every pop hands over the smallest number that is left.",
      cells([4, 5, 8], { label, tones: { 0: "good" }, pointers: { next: 0 } }),
      text("seen so far", "1, 3", "dim"),
    );
    film.add(
      "A 2 arrives while others are still waiting. It goes to the front, ahead of patients who came earlier.",
      cells([2, 4, 8, 5], { label, tones: { 0: "lit" }, pointers: { next: 0 } }),
      text("seen so far", "1, 3", "dim"),
    );
    film.add(
      "Each arrival or pop moved only a few numbers. That stays true in a very long heap, which is why a heap beats sorting the whole list again after every change.",
      cells([2, 4, 8, 5], { label, tones: { 0: "good" }, pointers: { next: 0 } }),
    );
    return film.frames;
  },
  pattern: "heap",
};

const grids: Primer = {
  id: "grids",
  title: "Grids",
  group: "structures",
  gist: "A grid is a list of rows, and each row is a list, so every cell is reached with a row number and then a column number.",
  body: `A grid is a table of values: a seating chart, a game board, a map. Python has no special grid type. You make one by putting lists inside a list. The outer list holds the rows, and each row is a list of cells. Other names you will meet are matrix and 2D list.

To reach a cell, give the row first and the column second: \`grid[row][col]\`. Both count from 0, and row 0 is the top row. The same form writes to a cell: \`grid[1][2] = "x"\`.

- \`len(grid)\` is the number of rows.
- \`len(grid[0])\` is the number of columns.
- Two loops, one inside the other, visit every cell: rows on the outside, columns on the inside.

A cell at \`(r, c)\` has up to four neighbors. Up is \`(r - 1, c)\`, down is \`(r + 1, c)\`, left is \`(r, c - 1)\` and right is \`(r, c + 1)\`. Cells on an edge have fewer. Before stepping to a neighbor, check that its row is from 0 to \`rows - 1\` and its column is from 0 to \`cols - 1\`.

To build a blank grid, write \`[[0] * cols for _ in range(rows)]\`. That makes a fresh row each time. The shorter \`[[0] * cols] * rows\` prints the same, but it is one row repeated, so changing one cell changes that column in every row.`,
  snippets: [
    {
      caption: "Read and write a cell",
      code: `seats = [
    ["ana", "bo", "cy"],
    ["dee", "eli", "fay"],
]
print(seats[0][2])          # cy    (row 0, column 2)
seats[1][0] = "gus"         # replace dee
print(seats[1])             # ['gus', 'eli', 'fay']
print(len(seats), len(seats[0]))    # 2 3  (rows, columns)`,
    },
    {
      caption: "Visit every cell",
      code: `coins = [
    [0, 2, 0],
    [5, 0, 1],
]
for r in range(len(coins)):
    for c in range(len(coins[0])):
        if coins[r][c] > 0:
            print(r, c, coins[r][c])
# 0 1 2
# 1 0 5
# 1 2 1`,
    },
    {
      caption: "The neighbors of a cell",
      code: `rows, cols = 3, 4
r, c = 0, 3                 # the top right corner
steps = [(-1, 0), (1, 0), (0, -1), (0, 1)]
for dr, dc in steps:        # up, down, left, right
    nr, nc = r + dr, c + dc
    if 0 <= nr < rows and 0 <= nc < cols:
        print(nr, nc)
# 1 3
# 0 2`,
    },
    {
      caption: "Build a blank grid, and the trap",
      code: `fresh = [[0] * 3 for _ in range(2)]
fresh[0][0] = 9
print(fresh)                # [[9, 0, 0], [0, 0, 0]]

trap = [[0] * 3] * 2        # one row, used twice
trap[0][0] = 9
print(trap)                 # [[9, 0, 0], [9, 0, 0]]`,
    },
  ],
  pitfalls: [
    "It is `grid[row][col]`, row first. The row is how far down and the column is how far across, which is the opposite of the x, y order from math class.",
    "`[[0] * cols] * rows` repeats one row. Change one cell and every row changes. Build with `[[0] * cols for _ in range(rows)]`.",
    "A negative index does not fail. `grid[-1][c]` quietly reads the last row, so stepping up from row 0 wraps to the bottom unless you check `0 <= r` first.",
    "`len(grid)` is the rows and `len(grid[0])` is the columns. Swapping them only shows on a grid that is not square, so test with one that is 2 by 3.",
  ],
  links: [
    { label: "Python tutorial: Nested list comprehensions", href: "https://docs.python.org/3/tutorial/datastructures.html#nested-list-comprehensions" },
    { label: "Python FAQ: Creating a multidimensional list", href: "https://docs.python.org/3/faq/programming.html#how-do-i-create-a-multidimensional-list" },
  ],
  film: () => {
    const film = new Film();
    const axes = { label: "seats", rowLabels: [0, 1, 2], colLabels: [0, 1, 2, 3] };
    const before = [
      ["ana", "bo", "cy", "dee"],
      ["eli", "fay", "gus", "hal"],
      ["ivy", "jo", "kai", "lea"],
    ];
    const chart = [["ana", "bo", "cy", "max"], before[1], before[2]];
    film.add(
      "A seating chart is a grid: three rows of four seats. Rows are numbered down the side and columns along the top. Both start at 0.",
      grid(before, axes),
    );
    film.add(
      "To find a seat, pick the row first. Row 1 is the second row down.",
      grid(before, { ...axes, tones: { "1,0": "lit", "1,1": "lit", "1,2": "lit", "1,3": "lit" } }),
    );
    film.add(
      "Then pick the column inside that row. Row 1, column 2 is gus.",
      grid(before, { ...axes, tones: { "1,0": "cool", "1,1": "cool", "1,2": "good", "1,3": "cool" } }),
      text("seats[1][2]", "gus", "good"),
    );
    film.add(
      "Writing uses the same two numbers. The seat at row 0, column 3 changes from dee to max. No other cell is touched.",
      grid(chart, { ...axes, tones: { "0,3": "lit" } }),
    );
    film.add(
      "To visit every cell, use two loops. The outer one picks a row and the inner one walks along it. Here row 0 is finished and the walk has reached row 1, column 1.",
      grid(chart, { ...axes, tones: { "0,0": "dim", "0,1": "dim", "0,2": "dim", "0,3": "dim", "1,0": "dim", "1,1": "lit" } }),
      text("row", 1),
      text("column", 1),
    );
    film.add(
      "The seat at row 1, column 1 has four neighbors. Up and down change the row by one. Left and right change the column by one.",
      grid(chart, { ...axes, tones: { "1,1": "lit", "0,1": "cool", "2,1": "cool", "1,0": "cool", "1,2": "cool" } }),
    );
    film.add(
      "A corner seat has fewer. From row 0, column 3, a step up or a step right would leave the grid. Only down and left are real seats.",
      grid(chart, { ...axes, tones: { "0,3": "lit", "1,3": "good", "0,2": "good" } }),
      text("up", "row -1, off the grid", "hot"),
      text("right", "column 4, off the grid", "hot"),
    );
    film.add(
      "So check before you step. Here a row must be from 0 to 2 and a column from 0 to 3. A neighbor that fails the check is skipped.",
      grid(chart, { ...axes, tones: { "0,3": "lit", "1,3": "good", "0,2": "good" } }),
      text("rows", "0 to 2", "cool"),
      text("columns", "0 to 3", "cool"),
    );
    film.add(
      "Building a blank grid the right way gives every row a list of its own. Write a 9 into the top left cell and only that cell changes.",
      grid(
        [
          [9, 0, 0],
          [0, 0, 0],
        ],
        { label: "a fresh row each time", tones: { "0,0": "good" } },
      ),
    );
    film.add(
      "The trap is a grid made by repeating one row. Both rows are the same list seen twice, so the 9 shows up in every row.",
      grid(
        [
          [9, 0, 0],
          [9, 0, 0],
        ],
        { label: "one row, repeated", tones: { "0,0": "hot", "1,0": "hot" } },
      ),
    );
    return film.frames;
  },
};

export const structures: Primer[] = inOrder("structures", [dicts, sets, stacks, queues, heaps, grids], structuresMore);
