import { Film, cells, chars, dict, span, text, tone } from "@/lib/viz";
import { inOrder } from "./ids";
import { pythonMore } from "./python-more";
import type { Primer } from "./types";

const functions: Primer = {
  id: "functions",
  title: "Functions",
  group: "python",
  gist: "A function is a named block of code. You pass values in, it does its work, and it hands one result back with return.",
  body: `A function is a small machine with a name. You build it once with \`def\`, then run it as often as you like by writing its name followed by parentheses. Running it is known as **calling** the function. Other languages call functions methods, procedures or subroutines.

The names inside the parentheses on the \`def\` line are **parameters**. The values you pass in when you call are **arguments**. Each argument is stored in the parameter at the same position.

\`return\` hands a value back to the line that made the call, and the function stops right there. The caller can store that value, compare it or pass it on.

Coding tests, and every level in this game, work the same way. They call your function and compare what comes back with the expected answer. They never look at the screen.

- \`print\` shows a value to a person. \`return\` gives a value to the program. They are different things.
- A function that ends without reaching a \`return\` hands back \`None\`.
- Return the type that was asked for. The number \`42\` and the string \`"42"\` are not equal, and neither are \`[42]\` and \`42\`.`,
  snippets: [
    {
      caption: "Define it, call it, use the result",
      code: `def area(width, height):
    return width * height

room = area(4, 5)
print(room)               # 20
print(area(2, 3) + 1)     # 7`,
    },
    {
      caption: "Printing is not returning",
      code: `def shout(word):
    print(word.upper())   # shows it, hands nothing back

def loud(word):
    return word.upper()   # hands the value back

a = shout("hi")           # HI appears on screen
b = loud("hi")            # nothing appears
print(a)                  # None
print(b)                  # HI`,
    },
    {
      caption: "Return ends the function",
      code: `def shipping(total):
    if total >= 50:
        return 0          # the function stops here
    return 5              # reached only when total is under 50

print(shipping(80))       # 0
print(shipping(20))       # 5`,
    },
    {
      caption: "Return the type that was asked for",
      code: `def count_as_number(names):
    return len(names)

def count_as_text(names):
    return str(len(names))

guests = ["ana", "bo", "cy"]
print(count_as_number(guests) == 3)    # True
print(count_as_text(guests) == 3)      # False: "3" is not 3
print([3] == 3)                        # False: [3] is a list`,
    },
  ],
  pitfalls: [
    "Printing the answer instead of returning it. The screen shows the right value, but the caller receives `None` and every test fails.",
    "Leaving off the parentheses. `area` is the function itself. `area(4, 5)` calls it and gives you the result.",
    'Returning the wrong type: the string `"12"` where the number `12` was asked for, or one value where a list was asked for.',
    "Writing code below a `return` at the same indent. The function has already stopped, so those lines never run.",
  ],
  links: [
    { label: "Python tutorial: Defining functions", href: "https://docs.python.org/3/tutorial/controlflow.html#defining-functions" },
    { label: "Python reference: The return statement", href: "https://docs.python.org/3/reference/simple_stmts.html#the-return-statement" },
    { label: "Wikipedia: Function (computer programming)", href: "https://en.wikipedia.org/wiki/Function_(computer_programming)" },
  ],
  film: () => {
    const film = new Film();
    film.add(
      "A function waits until it is called. Here it is called with two arguments, 4 and 5.",
      text("the call", "area(4, 5)"),
      cells([4, 5], { label: "arguments", tones: tone([0, 1], "lit") }),
    );
    film.add(
      "The arguments are stored in the parameters, in order. Width gets 4 and height gets 5.",
      text("the call", "area(4, 5)"),
      dict(
        [
          ["width", 4],
          ["height", 5],
        ],
        { label: "parameters", tones: { width: "lit", height: "lit" } },
      ),
    );
    film.add(
      "The body of the function runs with those values and works out 4 times 5.",
      dict(
        [
          ["width", 4],
          ["height", 5],
        ],
        { label: "parameters" },
      ),
      text("width * height", 20, "lit"),
    );
    film.add(
      "Return hands 20 back to the line that made the call. The function is finished.",
      text("the call", "area(4, 5)"),
      text("returned", 20, "good"),
    );
    film.add(
      "Now a version that prints 20 and has no return. The screen shows 20, but the caller is handed None. A test only sees what is returned.",
      text("on screen", 20),
      text("returned", "None", "hot"),
    );
    return film.frames;
  },
};

const conditionals: Primer = {
  id: "conditionals",
  title: "Conditionals",
  group: "python",
  gist: "An if statement lets a program choose. It tests a condition and runs one block of code or another, depending on the answer.",
  body: `A condition is a question with a yes or no answer, such as \`age < 13\`. Python answers \`True\` or \`False\`, and an \`if\` statement runs its indented block only when the answer is \`True\`. Choosing between blocks like this is also called branching. Some languages write \`elif\` as \`else if\`.

A chain of \`if\`, \`elif\` and \`else\` is read from the top down. Python stops at the **first** condition that is true, runs that one block and skips the rest of the chain, even if a later condition would have been true as well. \`else\` has no condition. It catches whatever is left.

So the order of the checks is part of the logic. Put the narrowest case first and the widest last. When a wide check sits on top, a narrower one below it can never run.

- Comparisons such as \`==\`, \`<\`, \`<=\`, \`>\` and \`>=\` produce \`True\` or \`False\`.
- \`and\` needs both sides to be true. \`or\` needs at least one. \`not\` flips the answer.
- Separate \`if\` statements are each tested on their own. The links of an \`elif\` chain are tested only until one matches.

Reach for a chain whenever a problem sorts values into bands, or names a special case that needs different handling.`,
  snippets: [
    {
      caption: "One choice out of several",
      code: `def ticket_price(age):
    if age < 5:
        return 0
    elif age < 13:
        return 8
    elif age >= 65:
        return 9
    else:
        return 14

print(ticket_price(3))     # 0
print(ticket_price(10))    # 8
print(ticket_price(70))    # 9
print(ticket_price(30))    # 14`,
    },
    {
      caption: "The order of the checks matters",
      code: `def band_wrong(score):
    if score >= 60:
        return "pass"
    elif score >= 90:      # never reached
        return "honors"
    return "fail"

def band(score):
    if score >= 90:
        return "honors"
    elif score >= 60:
        return "pass"
    return "fail"
print(band_wrong(95), band(95))    # pass honors`,
    },
    {
      caption: "Comparing and combining",
      code: `age = 16
has_ticket = True
with_adult = False

print(age >= 18 or with_adult)     # False
print(has_ticket and age >= 12)    # True
print(not has_ticket)              # False
print(age != 18)                   # True: != means "not equal"
print(13 <= age <= 19)             # True: between 13 and 19`,
    },
    {
      caption: "Separate ifs versus one chain",
      code: `weight = 12
notes = []
if weight > 5:
    notes.append("heavy")
if weight > 10:              # a new if, so it is tested too
    notes.append("two people")
print(notes)                 # ['heavy', 'two people']

if weight > 5:
    size = "heavy"
elif weight > 10:            # skipped: the chain already matched
    size = "very heavy"
print(size)                  # heavy`,
    },
  ],
  pitfalls: [
    "Writing `=` where `==` was meant. One equals sign stores a value. Two ask whether two values are equal.",
    "Putting the widest check first. Only the first true branch of a chain runs, so a narrower check placed below it is never reached.",
    "Writing `if x == 1 or 2`. Python reads that as `(x == 1) or 2`, which always counts as true. Spell out both sides: `x == 1 or x == 2`.",
    "Using a row of separate `if` statements when only one block should run. Each `if` is tested on its own. Use `elif` so that one match ends the chain.",
  ],
  links: [
    { label: "Python tutorial: if statements", href: "https://docs.python.org/3/tutorial/controlflow.html#if-statements" },
    { label: "Python reference: Comparisons", href: "https://docs.python.org/3/library/stdtypes.html#comparisons" },
    { label: "Python reference: and, or, not", href: "https://docs.python.org/3/library/stdtypes.html#boolean-operations-and-or-not" },
  ],
  film: () => {
    const film = new Film();
    const prices = ["under 5", "under 13", "65 or over", "everyone else"];
    film.add(
      "A visitor aged 10 wants a ticket. The checks in the chain are read from the top down, left to right here.",
      text("age", 10),
      cells(prices, { label: "checks, in order" }),
    );
    film.add(
      "Is 10 under 5? No. That branch is skipped and the next check is tried.",
      text("age", 10),
      cells(prices, { label: "checks, in order", tones: { 0: "hot" } }),
    );
    film.add(
      "Is 10 under 13? Yes. This branch runs and the price is 8.",
      text("age", 10),
      cells(prices, { label: "checks, in order", tones: { 0: "dim", 1: "good" } }),
      text("price", 8, "good"),
    );
    film.add(
      "The chain is over. The checks below the match are never tested, whatever they say.",
      text("age", 10),
      cells(prices, { label: "checks, in order", tones: { 0: "dim", 1: "good", 2: "dim", 3: "dim" } }),
      text("price", 8, "good"),
    );
    film.add(
      "Order matters. Here a wide check sits on top: 60 or more is a pass. A score of 95 matches it straight away.",
      text("score", 95),
      cells(["60 or more", "90 or more", "everyone else"], { label: "checks, in order", tones: { 0: "lit" } }),
      text("result", "pass", "hot"),
    );
    film.add(
      "The honors check can never run. Every score of 90 or more has already been caught by the check above it.",
      text("score", 95),
      cells(["60 or more", "90 or more", "everyone else"], { label: "checks, in order", tones: { 0: "lit", 1: "hot", 2: "dim" } }),
      text("result", "pass", "hot"),
    );
    film.add(
      "Put the narrow check first. Now 95 is caught as honors, and a score of 70 falls through to the pass check.",
      text("score", 95),
      cells(["90 or more", "60 or more", "everyone else"], { label: "checks, in order", tones: { 0: "good", 1: "dim", 2: "dim" } }),
      text("result", "honors", "good"),
    );
    return film.frames;
  },
};

const loops: Primer = {
  id: "loops",
  title: "Loops",
  group: "python",
  gist: "A loop runs the same block of code again and again: once for each item in a sequence, or for as long as a condition stays true.",
  body: `A loop repeats a block of code. A \`for\` loop takes the items of a sequence one at a time: the numbers in a list, the characters of a string, the keys of a dictionary. A \`while\` loop keeps going for as long as its condition is true, which suits jobs where you cannot say in advance how many passes it will take. Repeating like this is also called iteration.

\`range(n)\` supplies the numbers \`0\` up to \`n - 1\`. It stops one short of \`n\`. \`range(1, n + 1)\` gives \`1\` through \`n\`.

Most loop problems share one shape, called an **accumulator**:

- Before the loop, make a variable for the answer so far: \`0\` for a total or a count, \`[]\` for a list.
- Inside the loop, look at one item and update that variable.
- After the loop, the variable holds the finished answer.

When a problem says "how many", "the total", "every item that" or "for each", this is the shape to reach for. A loop over a list visits each item once, so the work grows in step with the length of the list. That is written \`O(n)\`.

\`break\` leaves a loop early. \`continue\` skips ahead to the next pass. \`enumerate\` hands you each item together with its position.`,
  snippets: [
    {
      caption: "for, range and a running total",
      code: `prices = [4, 10, 3]
total = 0                   # start before the loop
for price in prices:
    total += price          # update inside it
print(total)                # 17

for n in range(3):
    print(n)                # 0, then 1, then 2
print(list(range(1, 4)))    # [1, 2, 3]`,
    },
    {
      caption: "Count some items, collect others",
      code: `scores = [72, 95, 58, 88]
passed = 0
for score in scores:
    if score >= 60:
        passed += 1
print(passed)               # 3

squares = []
for n in range(1, 5):
    squares.append(n * n)
print(squares)              # [1, 4, 9, 16]`,
    },
    {
      caption: "enumerate, continue and break",
      code: `queue = ["ana", "bo", "", "cy", "dee"]
for position, name in enumerate(queue):
    if name == "":
        continue            # skip the blank entry
    if name == "cy":
        print("cy is at", position)    # cy is at 3
        break               # stop looking
    print("saw", name)      # saw ana, then saw bo`,
    },
    {
      caption: "while: repeat until it is no longer true",
      code: `balance = 100
months = 0
while balance < 150:
    balance += 20           # this is what ends the loop
    months += 1
print(months, balance)      # 3 160`,
    },
  ],
  pitfalls: [
    "`range(n)` stops at `n - 1`. To include `n` itself, write `range(1, n + 1)`.",
    "Creating the accumulator inside the loop. It is reset on every pass, so only the last item counts. Create it once, above the loop.",
    "A `while` loop whose condition never becomes false runs forever. Something inside the loop has to move it toward stopping.",
    "Indenting `return` so it sits inside the loop body. The function then ends on the first pass. Line it up with the `for` so it runs after the loop.",
  ],
  links: [
    { label: "Python tutorial: for statements", href: "https://docs.python.org/3/tutorial/controlflow.html#for-statements" },
    { label: "Python tutorial: The range() function", href: "https://docs.python.org/3/tutorial/controlflow.html#the-range-function" },
    { label: "Python reference: enumerate", href: "https://docs.python.org/3/library/functions.html#enumerate" },
  ],
  film: () => {
    const film = new Film();
    const prices = [4, 10, 3, 8];
    const seen = (i: number) => ({ ...tone(span(0, i - 1), "dim"), [i]: "lit" as const });
    film.add(
      "Four prices. The job is to add them up and to count how many are over 5. Both answers start at zero, before the loop begins.",
      cells(prices, { label: "prices" }),
      text("total", 0),
      text("over 5", 0),
    );
    film.add(
      "First pass. The loop hands over 4. It is added to the total. It is not over 5, so the count stays at 0.",
      cells(prices, { label: "prices", tones: seen(0) }),
      text("total", 4, "lit"),
      text("over 5", 0),
    );
    film.add(
      "Second pass. 10 is added and the total is now 14. 10 is over 5, so the count goes up by one.",
      cells(prices, { label: "prices", tones: seen(1) }),
      text("total", 14, "lit"),
      text("over 5", 1, "good"),
    );
    film.add(
      "Third pass. 3 brings the total to 17. It is not over 5, so the count is left alone.",
      cells(prices, { label: "prices", tones: seen(2) }),
      text("total", 17, "lit"),
      text("over 5", 1),
    );
    film.add(
      "Fourth pass. 8 brings the total to 25, and the count goes up to 2.",
      cells(prices, { label: "prices", tones: seen(3) }),
      text("total", 25, "lit"),
      text("over 5", 2, "good"),
    );
    film.add(
      "No items are left, so the loop ends. The two variables now hold the finished answers.",
      cells(prices, { label: "prices", tones: tone(span(0, 3), "dim") }),
      text("total", 25, "good"),
      text("over 5", 2, "good"),
    );
    film.add(
      "The same shape builds a list. Start with an empty list, then loop over the numbers 1 to 4.",
      cells([1, 2, 3, 4], { label: "numbers" }),
      cells([], { label: "squares" }),
    );
    film.add(
      "Each pass multiplies one number by itself and adds the result to the end of the new list. Two passes in, it holds 1 and 4.",
      cells([1, 2, 3, 4], { label: "numbers", tones: { 0: "dim", 1: "lit" } }),
      cells([1, 4], { label: "squares", tones: { 1: "good" } }),
    );
    film.add(
      "After the last pass the list holds all four squares. Start before the loop, update inside it, read the answer after it.",
      cells([1, 2, 3, 4], { label: "numbers", tones: tone(span(0, 3), "dim") }),
      cells([1, 4, 9, 16], { label: "squares", tones: tone(span(0, 3), "good") }),
    );
    return film.frames;
  },
  pattern: "loops",
};

const arithmetic: Primer = {
  id: "arithmetic",
  title: "Arithmetic and Remainders",
  group: "python",
  gist: "Python does everyday arithmetic, plus two operators worth knowing well: // for whole-number division and % for the remainder.",
  body: `\`+\`, \`-\` and \`*\` work the way they do on paper, and \`**\` raises to a power. Division comes in two kinds. \`/\` always gives a **float**, a number with a decimal point, even when the answer is whole: \`6 / 2\` is \`3.0\`. \`//\` gives the whole-number part and drops the rest, which is called floor division. Whole numbers are **integers**, or \`int\`.

\`%\` gives what is left over. Share 17 cookies among 5 children: each child gets \`17 // 5\`, which is 3, and \`17 % 5\`, which is 2, stay in the jar. \`%\` is the remainder or **modulo** operator, said "mod". \`divmod(17, 5)\` gives both answers at once.

The remainder is more useful than it first looks:

- **Nothing left over.** A remainder of \`0\` means the division came out exact. 20 chairs fill rows of 4 with no chair left over, so \`20 % 4\` is \`0\`.
- **Even or odd.** \`n % 2\` is \`0\` for an even number and \`1\` for an odd one.
- **Last digit.** \`n % 10\` is the last digit of \`n\`, and \`n // 10\` is \`n\` with that digit removed.
- **Wrapping around.** Clocks and weekdays start again after a fixed count. \`(hour + 5) % 24\` is always a real hour.

When a problem mentions digits, taking turns, every second item, or anything that repeats in a cycle, think of \`%\`.`,
  snippets: [
    {
      caption: "The operators",
      code: `print(7 + 2, 7 - 2, 7 * 2)    # 9 5 14
print(7 / 2)                  # 3.5
print(6 / 2)                  # 3.0  a float, though it is whole
print(7 // 2)                 # 3    the whole-number part
print(7 % 2)                  # 1    what is left over
print(2 ** 10)                # 1024
print(divmod(17, 5))          # (3, 2)  both answers at once`,
    },
    {
      caption: "What a remainder tells you",
      code: `hour = 22
print((hour + 5) % 24)      # 3: five hours after 22:00 is 03:00

seat = 23
print(seat % 2 == 0)        # False: 23 is odd

print(4827 % 10)            # 7: the last digit
print(4827 // 10)           # 482: everything before it`,
    },
    {
      caption: "Split and wrap with divmod and %",
      code: `minutes = 135
hours, left = divmod(minutes, 60)
print(hours, left)              # 2 15

days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
today = 5                       # Sat
print(days[(today + 3) % 7])    # Tue`,
    },
    {
      caption: "int and float",
      code: `print(type(3), type(3.0))   # <class 'int'> <class 'float'>
print(3 == 3.0)             # True
print(10 / 5)               # 2.0
print(10 // 5)              # 2
print(int(7.9))             # 7  cuts the decimals off
print(round(7.9))           # 8
print(0.1 + 0.2)            # 0.30000000000000004
print(-7 // 2, -7 % 2)      # -4 1`,
    },
  ],
  pitfalls: [
    "`/` always gives a float. `10 / 5` is `2.0`, not `2`. When the answer should be a whole number, use `//`.",
    "Dividing by zero raises `ZeroDivisionError`, and that includes `//` and `%`. Check the divisor first if it could be 0.",
    "With negative numbers `//` rounds down, not toward zero. `-7 // 2` is `-4`, and `-7 % 2` is `1`.",
    "Floats are not exact. `0.1 + 0.2 == 0.3` is `False`. Stay with integers when you can, for example by counting money in cents.",
  ],
  links: [
    { label: "Python tutorial: Numbers", href: "https://docs.python.org/3/tutorial/introduction.html#numbers" },
    { label: "Python reference: Numeric types", href: "https://docs.python.org/3/library/stdtypes.html#numeric-types-int-float-complex" },
    { label: "Wikipedia: Modular arithmetic", href: "https://en.wikipedia.org/wiki/Modular_arithmetic" },
  ],
  film: () => {
    const film = new Film();
    const cookies = span(1, 17);
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    film.add("17 cookies are shared among 5 children, one round of 5 at a time.", cells(cookies, { label: "17 cookies" }));
    film.add(
      "Three full rounds hand out 15 cookies. Whole-number division counts the rounds: 17 divided by 5 is 3.",
      cells(cookies, {
        label: "17 cookies",
        tones: { ...tone(span(0, 4), "good"), ...tone(span(5, 9), "cool"), ...tone(span(10, 14), "good") },
      }),
      text("17 // 5", 3, "good"),
    );
    film.add(
      "Two cookies are left, too few for another round. That leftover is the remainder.",
      cells(cookies, { label: "17 cookies", tones: { ...tone(span(0, 14), "dim"), ...tone([15, 16], "lit") } }),
      text("17 // 5", 3),
      text("17 % 5", 2, "lit"),
    );
    film.add(
      "A remainder also wraps a count around. Number the days of the week 0 to 6. Today is Saturday, day 5.",
      cells(days, { label: "week", index: true, tones: { 5: "lit" } }),
    );
    film.add(
      "Count on three days. Sunday is one. Then the week runs out and starts again: Monday is two and Tuesday is three.",
      cells(days, { label: "week", index: true, tones: { 5: "dim", 6: "cool", 0: "cool", 1: "lit" } }),
    );
    film.add(
      "The arithmetic agrees. 5 plus 3 is 8, and 8 divided by 7 leaves 1. Day 1 is Tuesday.",
      cells(days, { label: "week", index: true, tones: { 1: "good" } }),
      text("(5 + 3) % 7", 1, "good"),
    );
    film.add(
      "Dividing by 10 splits off the last digit. The remainder is that digit, and the whole-number part is everything before it.",
      cells([4, 8, 2, 7], { label: "4827", tones: { ...tone(span(0, 2), "cool"), 3: "lit" } }),
      text("4827 % 10", 7, "lit"),
      text("4827 // 10", 482, "cool"),
    );
    return film.frames;
  },
  pattern: "math",
};

const strings: Primer = {
  id: "strings",
  title: "Strings",
  group: "python",
  gist: "A string is text stored as a row of characters. Each character has a numbered position you can read but never change in place.",
  body: `A string is a piece of text: a row of characters in a fixed order. Python calls the type \`str\`. Each character has a position, called its **index**, and counting starts at 0, so the first character of \`word\` is \`word[0]\`. Negative indexes count from the other end: \`word[-1]\` is the last character. \`len(word)\` says how many characters there are.

A **slice** copies out part of a string. \`word[start:stop]\` begins at \`start\` and ends one before \`stop\`. Leave \`start\` out to begin at the front. Leave \`stop\` out to run to the end. A third number, the step, says how many positions to move each time, so \`word[::2]\` takes every second character.

Strings are **immutable**: once made, a string cannot be changed. Methods such as \`lower()\` give back a new string and leave the old one alone. To build text piece by piece, collect the pieces in a list and glue them together at the end with \`join\`.

- A \`for\` loop over a string hands you its characters one at a time.
- \`"cat" in text\` asks whether one string appears inside another.
- \`split\` cuts a string into a list of words. \`join\` does the opposite.
- \`isalpha\`, \`isdigit\` and \`isalnum\` report what kind of characters a string holds.

Problems about words, letters or text are string problems. Most come down to walking along the positions and building a new string from what you find.`,
  snippets: [
    {
      caption: "Positions and length",
      code: `word = "planet"
print(len(word))        # 6
print(word[0])          # p
print(word[5])          # t
print(word[-1])         # t  the last character
print(word[-2])         # e  second from the end`,
    },
    {
      caption: "Slices: start, stop, step",
      code: `word = "planet"
print(word[1:5])        # lane  positions 1, 2, 3, 4
print(word[:4])         # plan  start left out
print(word[4:])         # et    stop left out
print(word[::2])        # pae   every second character
print(word[1::2])       # lnt   every second, from position 1
print(word)             # planet  slicing never changes it`,
    },
    {
      caption: "Build a new string with a list and join",
      code: `phone = "555-0142"
parts = []
for ch in phone:
    if ch.isdigit():
        parts.append("#")
    else:
        parts.append(ch)
masked = "".join(parts)
print(masked)           # ###-####
print(phone)            # 555-0142  the original is untouched`,
    },
    {
      caption: "Methods worth knowing",
      code: `line = "  Red Green Blue  "
clean = line.strip()
print(clean)                # Red Green Blue
print(clean.lower())        # red green blue
print(clean.upper())        # RED GREEN BLUE
words = clean.split()
print(words)                # ['Red', 'Green', 'Blue']
print("-".join(words))      # Red-Green-Blue
print("Green" in clean)     # True
print("abc".isalpha())      # True
print("abc1".isalpha())     # False
print("abc1".isalnum())     # True
print("a b".isalnum())      # False  a space is neither`,
    },
  ],
  pitfalls: [
    'Trying to change one character. `word[0] = "P"` raises `TypeError`. Build a new string instead.',
    "Forgetting that methods return a new string. `name.lower()` on a line of its own changes nothing. Write `name = name.lower()`.",
    "The last index is `len(s) - 1`, so `s[len(s)]` raises `IndexError`. A slice is more forgiving: it stops at the end without an error.",
    'Uppercase and lowercase letters are different characters, so `"A" == "a"` is `False`. Lowercase both sides first when case should not matter.',
  ],
  links: [
    { label: "Python tutorial: Text", href: "https://docs.python.org/3/tutorial/introduction.html#text" },
    { label: "Python reference: String methods", href: "https://docs.python.org/3/library/stdtypes.html#string-methods" },
    { label: "Python reference: Sequence operations", href: "https://docs.python.org/3/library/stdtypes.html#common-sequence-operations" },
  ],
  film: () => {
    const film = new Film();
    const word = "planet";
    film.add(
      "A string is a row of characters. Each one has a position, and the count starts at 0.",
      chars(word, { label: "word", index: true }),
    );
    film.add(
      "Position 0 is the first character, p.",
      chars(word, { label: "word", index: true, tones: { 0: "lit" } }),
      text("word[0]", "p", "lit"),
    );
    film.add(
      "Negative positions count from the other end. Minus 1 is the last character, t.",
      chars(word, { label: "word", index: true, tones: { 5: "lit" } }),
      text("word[-1]", "t", "lit"),
    );
    film.add(
      "A slice from 1 to 5 starts at position 1 and stops before position 5. The stop position is not included.",
      chars(word, { label: "word", index: true, tones: { ...tone(span(1, 4), "good"), 5: "hot" }, pointers: { start: 1, stop: 5 } }),
      text("word[1:5]", "lane", "good"),
    );
    film.add(
      "Leave the start out and the slice begins at the front. Stopping at 4 gives the first four characters.",
      chars(word, { label: "word", index: true, tones: { ...tone(span(0, 3), "good"), 4: "hot" }, pointers: { stop: 4 } }),
      text("word[:4]", "plan", "good"),
    );
    film.add(
      "A step of 2 takes every second character: positions 0, 2 and 4.",
      chars(word, { label: "word", index: true, tones: { ...tone([0, 2, 4], "good"), ...tone([1, 3, 5], "dim") } }),
      text("word[::2]", "pae", "good"),
    );
    film.add(
      "A string cannot be changed in place. Asking for an uppercase version builds a new string. The old one stays as it was.",
      chars(word, { label: "word" }),
      chars(word.toUpperCase(), { label: "new string", tones: tone(span(0, 5), "good") }),
    );
    film.add(
      "To build text piece by piece, collect the pieces in a list, then join them into one string at the end.",
      cells(["pla", "net", "ary"], { label: "pieces", tones: tone(span(0, 2), "cool") }),
      text("joined", "planetary", "good"),
    );
    return film.frames;
  },
  pattern: "strings",
};

const lists: Primer = {
  id: "lists",
  title: "Lists",
  group: "python",
  gist: "A list is an ordered row of values that can grow, shrink and change. Every item has a numbered position, counted from 0.",
  body: `A list keeps values in order under one name: \`[3, 8, 5]\`. Other languages call it an array. Positions are numbered from 0 as they are in a string, negative indexes count from the end, slices work the same way, and \`len\` gives the number of items. Reach for a list when the order of the values matters or you need to get at them by position.

Unlike a string, a list is **mutable**: it can be changed after it is made. \`append\` adds an item to the end and \`pop\` takes the last one off. Both take about the same time however long the list is (\`O(1)\`). Reading or replacing the item at a known index is as quick.

Searching is the slow part. \`x in items\` checks the items one by one until it finds a match, so on a long list it can take a while (\`O(n)\`). Adding or removing at the front is slow too, because every other item has to shift over by one.

- \`sorted(items)\` returns a new sorted list. \`items.sort()\` sorts the list itself and returns \`None\`.
- Both accept \`key=\` to choose what to sort by, and \`reverse=True\` for largest first.
- \`min\`, \`max\` and \`sum\` each take a whole list in one call.

Because a list can change, two names can end up attached to the same list. \`b = a\` does not make a copy. Change the list through one name and the other name shows the change too.`,
  snippets: [
    {
      caption: "Read, replace, grow, shrink",
      code: `queue = ["ana", "bo", "cy"]
print(queue[0], queue[-1])      # ana cy
queue[1] = "bea"                # replace an item
queue.append("dee")             # add to the end
print(queue)                    # ['ana', 'bea', 'cy', 'dee']
last = queue.pop()              # take the last item off
print(last, len(queue))         # dee 3
print(queue[1:])                # ['bea', 'cy']
print("cy" in queue)            # True  a search, item by item`,
    },
    {
      caption: "Position and value together",
      code: `temps = [18, 21, 19]
for i in range(len(temps)):
    print(i, temps[i])      # 0 18, then 1 21, then 2 19

for i, temp in enumerate(temps):
    print(i, temp)          # the same output, tidier code`,
    },
    {
      caption: "Two names, one list",
      code: `a = [1, 2, 3]
b = a               # a second name for the same list
b.append(4)
print(a)            # [1, 2, 3, 4]

c = a.copy()        # a separate list with the same items
c.append(5)
print(a)            # [1, 2, 3, 4]
print(c)            # [1, 2, 3, 4, 5]`,
    },
    {
      caption: "sorted, sort, min, max, sum",
      code: `scores = [72, 95, 58]
print(sorted(scores))                   # [58, 72, 95]
print(sorted(scores, reverse=True))     # [95, 72, 58]
print(scores)                           # [72, 95, 58]  unchanged
scores.sort()                           # sorts the list itself
print(scores)                           # [58, 72, 95]
print(min(scores), max(scores), sum(scores))    # 58 95 225

names = ["Cleo", "al", "Beatrix"]
print(sorted(names, key=len))           # ['al', 'Cleo', 'Beatrix']`,
    },
  ],
  pitfalls: [
    "`b = a` does not copy a list. Both names refer to one list, so a change made through either shows up in both. Use `a.copy()` or `a[:]` when you need a separate list.",
    "`items.sort()` returns `None`. Writing `items = items.sort()` throws the list away. Call `items.sort()` on a line of its own, or write `items = sorted(items)`.",
    "The last item is at index `len(items) - 1`. `items[len(items)]` raises `IndexError`, and so does any index on an empty list.",
    "`x in items` searches item by item. Run it inside a loop over a big list and the whole job turns slow. A set or a dictionary answers the same question far faster.",
  ],
  links: [
    { label: "Python tutorial: Lists", href: "https://docs.python.org/3/tutorial/introduction.html#lists" },
    { label: "Python tutorial: More on lists", href: "https://docs.python.org/3/tutorial/datastructures.html#more-on-lists" },
    { label: "Python how-to: Sorting", href: "https://docs.python.org/3/howto/sorting.html" },
  ],
  film: () => {
    const film = new Film();
    film.add(
      "A list keeps its items in order. Each one has a position, and the count starts at 0.",
      cells(["ana", "bo", "cy"], { label: "queue", index: true }),
    );
    film.add(
      "Ask for position 1 and the list goes straight to it. No other item is looked at.",
      cells(["ana", "bo", "cy"], { label: "queue", index: true, tones: { 1: "lit" } }),
      text("queue[1]", "bo", "lit"),
    );
    film.add(
      "A list can be changed. Here the item at position 1 is replaced with bea.",
      cells(["ana", "bea", "cy"], { label: "queue", index: true, tones: { 1: "good" } }),
    );
    film.add(
      "Append adds a new item at the end. Nothing else has to move, so it is quick.",
      cells(["ana", "bea", "cy", "dee"], { label: "queue", index: true, tones: { 3: "good" } }),
    );
    film.add(
      "Pop takes the last item off and hands it back.",
      cells(["ana", "bea", "cy"], { label: "queue", index: true }),
      text("popped", "dee", "cool"),
    );
    film.add(
      "Asking whether cy is in the list is a search. The list checks ana, then bea, then cy, one at a time, until it finds a match.",
      cells(["ana", "bea", "cy"], { label: "queue", index: true, tones: { 0: "dim", 1: "dim", 2: "good" } }),
      text("cy in queue", "True", "good"),
    );
    film.add(
      "Now give the list a second name, line. No copy is made. Both names are attached to the one list.",
      cells(["ana", "bea", "cy"], { label: "queue and line: one list", tones: tone(span(0, 2), "cool") }),
    );
    film.add(
      "Append eve through the second name. The first name shows eve as well, because there was only ever one list.",
      cells(["ana", "bea", "cy", "eve"], { label: "queue and line: one list", tones: { ...tone(span(0, 2), "cool"), 3: "hot" } }),
    );
    film.add(
      "A real copy is a separate list. Appending fay to the copy leaves the original alone.",
      cells(["ana", "bea", "cy", "eve"], { label: "queue" }),
      cells(["ana", "bea", "cy", "eve", "fay"], { label: "copy", tones: { 4: "good" } }),
    );
    film.add(
      "Sorting comes in two forms. One builds a new sorted list and leaves the original as it was. The other rearranges the original itself.",
      cells([72, 95, 58], { label: "scores" }),
      cells([58, 72, 95], { label: "new sorted list", tones: tone(span(0, 2), "good") }),
    );
    return film.frames;
  },
};

export const python: Primer[] = inOrder("python", [functions, conditionals, loops, arithmetic, strings, lists], pythonMore);
