import { Film, chain, dict, grid, text, type Tone } from "@/lib/viz";
import type { Primer } from "./types";

type Value = number | string | boolean;

/** How Python would write a value: text in quotes, True and False capitalized. */
const pyValue = (value: Value): string | number => {
  if (typeof value === "string") return `"${value}"`;
  if (typeof value === "boolean") return value ? "True" : "False";
  return value;
};

const variables: Primer = {
  id: "variables",
  title: "Variables",
  group: "python",
  gist: "A variable is a name that holds a value. The = sign stores a value under a name, and using the name later gives that value back.",
  body: `A program works with values: numbers, words, yes-or-no answers. To keep a value so you can use it later, you give it a name. A name together with the value it holds is called a **variable**.

\`cash = 10\` stores the value 10 under the name \`cash\`. Read it right to left: Python works out the right side first, then puts the result in a box labeled with the name on the left. So \`=\` means "store", not "is equal to". To ask whether two values are equal, Python uses \`==\`, two equals signs.

Python runs a program one line at a time, from the top down. Once that line has run, writing \`cash\` anywhere means "the value stored in cash". A name can be given a new value at any time. \`cash = cash + 5\` reads the old value, 10, adds 5, and stores 15 in its place. The 10 is gone.

The kinds of value you will meet first:

- Whole numbers, such as \`7\` or \`-3\`. Python calls them \`int\`, short for integer.
- Numbers with a decimal point, such as \`4.5\`. These are \`float\`.
- Text inside quotes, such as \`"Mia"\`. This is \`str\`, short for string.
- \`True\` and \`False\`, the answers to yes-or-no questions. These are \`bool\`, short for Boolean.

A name may use letters, digits and underscores, but cannot start with a digit. Capitals matter: \`Cash\` and \`cash\` are two different names.`,
  snippets: [
    {
      caption: "Store values, then use them",
      code: `price = 4
count = 3
total = price * count   # work out 4 * 3, store 12
print(total)            # 12`,
    },
    {
      caption: "Give a name a new value",
      code: `lives = 3
print(lives)            # 3
lives = lives - 1       # work out 3 - 1, then store 2
print(lives)            # 2
lives = 10              # the 2 is replaced
print(lives)            # 10`,
    },
    {
      caption: "The four kinds of value met first",
      code: `age = 12
height = 1.45
name = "Mia"
is_member = True
print(type(age))        # <class 'int'>
print(type(height))     # <class 'float'>
print(type(name))       # <class 'str'>
print(type(is_member))  # <class 'bool'>`,
    },
    {
      caption: "= stores, == compares",
      code: `x = 5                   # store 5 under the name x
print(x == 5)           # True    (is x equal to 5?)
print(x == 6)           # False
print("5" == 5)         # False   (text is not a number)`,
    },
  ],
  pitfalls: [
    "Writing `=` when you mean `==`. One equals sign stores a value. Two equals signs ask whether two values are the same.",
    "Using a name before any line has stored a value in it. Python reads from the top down, so the storing line must run first, or you get a `NameError`.",
    'Mixing up text and numbers. `"5"` in quotes is text, so `"5" + "5"` gives `"55"`, while `5 + 5` gives `10`.',
    "Expecting a name to update by itself. `total = price * count` is worked out once, when the line runs. Changing `price` afterwards does not change `total`.",
  ],
  links: [
    { label: "Python tutorial: Python as a calculator", href: "https://docs.python.org/3/tutorial/introduction.html#using-python-as-a-calculator" },
    { label: "Python reference: Assignment statements", href: "https://docs.python.org/3/reference/simple_stmts.html#assignment-statements" },
    { label: "Wikipedia: Variable (computer science)", href: "https://en.wikipedia.org/wiki/Variable_(computer_science)" },
  ],
  film: () => {
    const film = new Film();
    const label = "names and the values they hold";
    const boxes = new Map<string, Value>();
    const num = (name: string) => boxes.get(name) as number;
    const show = (tones: Record<string, Tone> = {}) =>
      dict(
        [...boxes].map(([name, value]) => [name, pyValue(value)] as [string, string | number]),
        { label, tones },
      );
    const steps: { line: string; name: string; reads: string[]; run: () => Value; note: (now: Value, before: Value | undefined) => string }[] = [
      {
        line: "cash = 10",
        name: "cash",
        reads: [],
        run: () => 10,
        note: (now) => `The right side is worked out first. It is ${now}, and it goes in a box labeled cash. The equals sign means store, not equal to.`,
      },
      {
        line: 'name = "Mia"',
        name: "name",
        reads: [],
        run: () => "Mia",
        note: (now) => `Text goes inside quotes. A second box, labeled name, now holds the text ${now}.`,
      },
      {
        line: "cash = cash + 5",
        name: "cash",
        reads: ["cash"],
        run: () => num("cash") + 5,
        note: (now, before) => `The right side runs first: read cash, which is ${before}, and add 5. Then the answer, ${now}, replaces what was in the box. The ${before} is gone.`,
      },
      {
        line: "price = 4.5",
        name: "price",
        reads: [],
        run: () => 4.5,
        note: () => "A number with a decimal point is stored the same way. Python calls it a float. A whole number is an int.",
      },
      {
        line: "rich = cash > 12",
        name: "rich",
        reads: ["cash"],
        run: () => num("cash") > 12,
        note: (now) => `Is cash, which is ${num("cash")}, bigger than 12? A yes-or-no question gives True or False. Here the answer is ${pyValue(now)}.`,
      },
      {
        line: "cash = cash - price",
        name: "cash",
        reads: ["cash", "price"],
        run: () => num("cash") - num("price"),
        note: (now, before) => `Cash minus price is ${before} minus ${num("price")}, which is ${now}. Only the cash box changes.`,
      },
    ];
    film.add(
      "Python runs a program one line at a time, from the top down. Before the first line runs, there are no names at all.",
      text("first line", steps[0].line),
      show(),
    );
    for (const step of steps) {
      const before = boxes.get(step.name);
      boxes.set(step.name, step.run());
      const tones: Record<string, Tone> = {};
      for (const name of step.reads) tones[name] = "cool";
      tones[step.name] = "lit";
      film.add(step.note(boxes.get(step.name)!, before), text("line running", step.line, "lit"), show(tones));
    }
    film.add(
      `The program is done. Each box holds the last value stored in it. Rich still says ${pyValue(boxes.get("rich")!)} although cash is now ${num("cash")}: its line ran earlier, and a box never updates by itself.`,
      show(Object.fromEntries([...boxes.keys()].map((name) => [name, "good" as Tone]))),
    );
    return film.frames;
  },
};

const errors: Primer = {
  id: "errors",
  title: "Reading Error Messages",
  group: "python",
  gist: "When Python cannot run a line, it stops and prints a message naming the kind of error, what went wrong, and the line where it happened.",
  body: `Every programmer sees error messages many times a day, experts included. An error is not a verdict on you. It is Python telling you where it got stuck and why, which is what you need to fix it.

When a line cannot run, Python stops and prints a message called a **traceback**. Read it from the bottom up:

- The last line names the kind of error, then says what went wrong: \`NameError: name 'totl' is not defined\`.
- Above it, a line such as \`File "shop.py", line 2\` says where. A copy of the failing line comes next.

This game shortens the message: the kind of error and what went wrong come first, and the line of your code is listed under them.

The four you will meet first:

- \`SyntaxError\`: Python could not read the code, so none of it ran. Look for a missing bracket, quote or colon, on that line or the one before.
- \`NameError\`: a name was used that holds no value. Usually a typo, or a name used before the line that stores it.
- \`TypeError\`: a value of the wrong kind, such as adding a number to text.
- \`IndexError\`: a list was asked for a position it does not have. A list of 3 items has positions 0, 1 and 2.

The examples below use \`try\` and \`except\` so they can show an error and keep going. Python runs the lines under \`try\`. If one raises the error named after \`except\`, Python runs the lines under \`except\` instead of stopping.`,
  snippets: [
    {
      caption: "NameError: a name with no value",
      code: `total = 12
try:
    print(totl)              # a typo: totl, not total
except NameError as err:
    print(err)               # name 'totl' is not defined
print(total)                 # 12`,
    },
    {
      caption: "TypeError: the wrong kind of value",
      code: `age = 30
try:
    print("Age: " + age)     # text plus a number
except TypeError as err:
    print(err)   # can only concatenate str (not "int") to str
print("Age: " + str(age))    # Age: 30`,
    },
    {
      caption: "IndexError: no such position",
      code: `seats = ["Al", "Bo", "Cy"]   # positions 0, 1 and 2
try:
    print(seats[3])
except IndexError as err:
    print(err)               # list index out of range
print(seats[2])              # Cy    (the last seat)`,
    },
    {
      caption: "SyntaxError: Python cannot read it",
      code: `code = 'print("hi"'          # the closing bracket is missing
try:
    exec(code)               # ask Python to run that text
except SyntaxError as err:
    print(err.msg)           # '(' was never closed
print("still running")       # still running`,
    },
  ],
  pitfalls: [
    "Reading only the top of the message. The useful part is at the bottom: the last line says what went wrong, and the line number above it says where.",
    "Staring at the line a `SyntaxError` names when the mistake is above it. A bracket or quote left open on one line often shows up as an error on the next.",
    "Fixing the line that failed when the cause is earlier. An `IndexError` on `seats[i]` can mean `i` was worked out wrong a few lines up.",
    "Changing things at random until the error goes away. Read the message, make one guess about the cause, change one thing, and run it again.",
  ],
  links: [
    { label: "Python tutorial: Errors and exceptions", href: "https://docs.python.org/3/tutorial/errors.html" },
    { label: "Python reference: Built-in exceptions", href: "https://docs.python.org/3/library/exceptions.html" },
    { label: "Wikipedia: Stack trace", href: "https://en.wikipedia.org/wiki/Stack_trace" },
  ],
  film: () => {
    const film = new Film();
    const traceback: [string, string][] = [
      ["first", "Traceback (most recent call last):"],
      ["second", 'File "shop.py", line 2, in <module>'],
      ["third", "print(totl)"],
      ["last", "NameError: name 'totl' is not defined"],
    ];
    const message = (focus: number | null) =>
      traceback.map(([label, line], i) => text(label, line, focus === null ? undefined : i === focus ? "lit" : "dim"));
    film.add(
      "A program stopped, and Python printed this message. It is called a traceback. It looks alarming, but it holds two useful facts.",
      ...message(null),
    );
    film.add(
      "Start at the bottom. The last line names the kind of error, a NameError, and says what went wrong: no value was ever stored under the name totl.",
      ...message(traceback.length - 1),
    );
    film.add("Now move up. This line says where it happened: line 2 of the file shop.py.", ...message(1));
    film.add(
      "Look at that line next to the one above it. Line 1 stored a value under total, but line 2 asks for totl. It is a typo.",
      text("line 1 of shop.py", "total = 12", "cool"),
      text("line 2 of shop.py", "print(totl)", "hot"),
    );
    film.add(
      "Fix the spelling and run it again. Line 2 now finds the value, and the program prints 12.",
      text("line 1 of shop.py", "total = 12"),
      text("line 2 of shop.py", "print(total)", "good"),
      text("printed", 12, "good"),
    );
    film.add(
      "Other errors read the same way. A TypeError means a value of the wrong kind: here a number was added to text. Turning the number into text first fixes it.",
      text("the line", '"Age: " + 30'),
      text("last line", 'TypeError: can only concatenate str (not "int") to str', "hot"),
    );
    film.add(
      "An IndexError means the list has no such position. Three seats sit at positions 0, 1 and 2, so asking for position 3 fails.",
      text("seats", '["Al", "Bo", "Cy"]'),
      text("the line", "print(seats[3])"),
      text("last line", "IndexError: list index out of range", "hot"),
    );
    film.add(
      "A SyntaxError means Python could not read the code at all, so not even the first line ran. Here a bracket was opened and never closed.",
      text("the line", 'print("hi"'),
      text("last line", "SyntaxError: '(' was never closed", "hot"),
    );
    return film.frames;
  },
};

const classes: Primer = {
  id: "classes",
  title: "Classes and Objects",
  group: "python",
  gist: "A class is a blueprint. Each object built from it keeps its own data, called attributes, and shares the functions that work on that data, called methods.",
  body: `A class describes a kind of thing. It is a blueprint, not the thing itself. Each thing you build from it is an **object**, also called an instance. One \`Account\` class can make thousands of accounts, each with its own owner and balance.

- \`__init__\` is the method that runs when an object is made. It sets the starting values. Other languages call it a constructor.
- \`self\` is the object a method is working on. \`self.balance = 0\` stores a value on that object. Values stored this way are **attributes**.
- A **method** is a function written inside the class. You call it on an object with a dot: \`ana.deposit(50)\`. Python passes the object in as \`self\`, so you never write it in the call.

Calling the class like a function, \`Account("Ana")\`, makes a new object and runs \`__init__\` on it. Two objects from one class share the methods but not the data. A deposit into one account leaves the other alone.

An attribute can hold any value, including another object. A song can keep a link to the song that plays after it: \`intro.next = theme\`. That does not copy the song. It refers to it, so following \`intro.next\` reaches the very same object. A missing link is written \`None\`.

Objects that refer to other objects are how linked lists and trees are built. Coding interviews also ask you to write a small class of your own, with methods that keep its data correct.`,
  snippets: [
    {
      caption: "One class, two objects",
      code: `class Account:
    def __init__(self, owner):
        self.owner = owner
        self.balance = 0

    def deposit(self, amount):
        self.balance += amount

ana = Account("Ana")
bo = Account("Bo")
ana.deposit(50)
print(ana.balance, bo.balance)   # 50 0`,
    },
    {
      caption: "A method that returns a value",
      code: `class Hero:
    def __init__(self, name, health):
        self.name = name
        self.health = health

    def take_hit(self, damage):
        self.health = max(0, self.health - damage)
        return self.health > 0     # still standing?

knight = Hero("Knight", 30)
print(knight.take_hit(12))         # True
print(knight.take_hit(25))         # False
print(knight.health)               # 0`,
    },
    {
      caption: "An object that refers to another",
      code: `class Song:
    def __init__(self, title):
        self.title = title
        self.next = None           # no next song yet

intro = Song("Intro")
theme = Song("Theme")
intro.next = theme                 # a link, not a copy
print(intro.next.title)            # Theme
theme.title = "Main Theme"
print(intro.next.title)            # Main Theme
print(theme.next)                  # None`,
    },
  ],
  pitfalls: [
    "Leaving `self` out of a method. `def deposit(amount):` inside a class receives the object as `amount`, so calling `ana.deposit(50)` fails with a `TypeError`.",
    "Writing `balance = 0` in `__init__` instead of `self.balance = 0`. Without `self.` it is a local name that vanishes when the method ends, and the object never gets the attribute.",
    "Putting `songs = []` directly under the `class` line. One list is then shared by every object. Create it inside `__init__` as `self.songs = []` so each object gets its own.",
    "Printing an object shows something like `<__main__.Song object at 0x104b2>`. Print an attribute such as `song.title`, or add a `__repr__` method that returns readable text.",
  ],
  links: [
    { label: "Python tutorial: A first look at classes", href: "https://docs.python.org/3/tutorial/classes.html#a-first-look-at-classes" },
    { label: "Wikipedia: Object-oriented programming", href: "https://en.wikipedia.org/wiki/Object-oriented_programming" },
  ],
  film: () => {
    class Account {
      balance = 0;
      constructor(readonly owner: string) {}
      deposit(amount: number) {
        this.balance += amount;
      }
    }
    const fields = (account: Account): [string, string | number][] => [
      ["owner", pyValue(account.owner)],
      ["balance", account.balance],
    ];
    const film = new Film();
    film.add(
      "A class is a blueprint. This one says every account has an owner and a balance, but the blueprint itself holds no money.",
      dict(
        [
          ["owner", "?"],
          ["balance", "?"],
        ],
        { label: "the Account class", tones: { owner: "dim", balance: "dim" } },
      ),
    );
    const ana = new Account("Ana");
    film.add(
      "Calling the class makes a new object and runs its setup method, which fills in the starting values.",
      dict(fields(ana), { label: "ana, an object", tones: { owner: "lit", balance: "lit" } }),
    );
    const bo = new Account("Bo");
    film.add(
      "A second call makes a second object from the same blueprint. It has its own owner and its own balance.",
      dict(fields(ana), { label: "ana" }),
      dict(fields(bo), { label: "bo", tones: { owner: "lit", balance: "lit" } }),
    );
    ana.deposit(50);
    film.add(
      `A deposit of 50 runs the method on one object, ana. Her balance becomes ${ana.balance}. Bo's balance is still ${bo.balance}.`,
      dict(fields(ana), { label: "ana", tones: { balance: "lit" } }),
      dict(fields(bo), { label: "bo", tones: { balance: "cool" } }),
    );
    const songs = [{ title: "Intro" }, { title: "Theme" }];
    film.add(
      "An attribute can hold another object. Each song keeps a title and a link to the song that plays next. The last song has no next song, so its link is None.",
      chain(
        songs.map((song) => song.title),
        { label: "songs", pointers: { intro: 0, theme: 1 } },
      ),
    );
    songs[1].title = "Main Theme";
    film.add(
      "Rename the second song. Following the first song's link shows the new name, because the link refers to that same object. Nothing was copied.",
      chain(
        songs.map((song) => song.title),
        { label: "songs", pointers: { intro: 0, theme: 1 }, tones: { 1: "lit" } },
      ),
    );
    return film.frames;
  },
};

/** The digits of n in base 2, highest place first, padded to `width`. */
const bitsOf = (n: number, width: number): number[] => Array.from({ length: width }, (_, i) => (n >> (width - 1 - i)) & 1);
/** What each place is worth, highest first: [8, 4, 2, 1] for width 4. */
const placeValues = (width: number): number[] => Array.from({ length: width }, (_, i) => 2 ** (width - 1 - i));

const binaryNumbers: Primer = {
  id: "binary-numbers",
  title: "Binary Numbers",
  group: "python",
  gist: "Computers store whole numbers in base 2, using only the digits 0 and 1. Each place is worth twice the place to its right.",
  body: `We write numbers in base 10. Each place is worth ten times the place to its right, so in 352 the 3 means three hundreds. Binary, or base 2, works the same way with only two digits, 0 and 1. Reading from the right, the places are worth 1, 2, 4, 8, 16 and so on, each twice the last. Each digit is called a **bit**.

To read \`1101\`, add up the places that hold a 1: 8 + 4 + 1 = 13. To write 6, find places that add up to it: 4 + 2, so \`110\`.

Python converts both ways. \`bin(13)\` gives the text \`'0b1101'\`, where \`0b\` marks it as binary. \`int("1101", 2)\` turns that text back into 13. You can also type \`0b1101\` straight into code.

Five operators work on the bits themselves, lining two numbers up place by place:

- \`a & b\` (and): 1 where both have a 1.
- \`a | b\` (or): 1 where either has a 1.
- \`a ^ b\` (exclusive or, XOR): 1 where exactly one has a 1.
- \`a << n\` moves every bit n places left and fills in 0s. Each place doubles the number.
- \`a >> n\` moves every bit n places right, dropping the lowest bits. Each place halves the number, rounding down.

Binary matters because it is how computers hold every number, and because a row of bits makes a compact set of yes-or-no switches, such as the read, write and run permissions on a file.`,
  snippets: [
    {
      caption: "Convert both ways",
      code: `print(bin(13))            # 0b1101
print(int("1101", 2))     # 13
print(0b1101)             # 13
print(bin(6)[2:])         # 110   (drop the 0b)`,
    },
    {
      caption: "Counting in binary",
      code: `for n in range(6):
    print(n, format(n, "03b"))   # three bits, padded with 0s
# 0 000
# 1 001
# 2 010
# 3 011
# 4 100
# 5 101`,
    },
    {
      caption: "And, or, XOR, place by place",
      code: `a = 0b1100                    # 12
b = 0b1010                    # 10
print(format(a & b, "04b"))   # 1000   1 where both are 1
print(format(a | b, "04b"))   # 1110   1 where either is 1
print(format(a ^ b, "04b"))   # 0110   1 where exactly one is 1`,
    },
    {
      caption: "Shifting left and right",
      code: `n = 0b101                     # 5
print(n << 1, bin(n << 1))    # 10 0b1010
print(n << 3)                 # 40   (5 times 8)
print(n >> 1, bin(n >> 1))    # 2 0b10   (half of 5, rounded down)`,
    },
  ],
  pitfalls: [
    '`bin()` returns text, not a number, and the text starts with `0b`. Use `bin(n)[2:]` or `format(n, "b")` when you want the digits alone.',
    '`int("1101")` without the 2 reads the digits as base 10 and gives one thousand one hundred one. Pass the base: `int("1101", 2)`.',
    "`^` is not a power in Python. `2 ^ 3` is 1, because it compares the bits of 2 and 3. Powers are written `2 ** 3`.",
    "`a & b == 0` means `a & (b == 0)`, because comparisons are worked out before `&`, `|` and `^`. Write `(a & b) == 0`.",
  ],
  links: [
    { label: "Python reference: Bitwise operations", href: "https://docs.python.org/3/library/stdtypes.html#bitwise-operations-on-integer-types" },
    { label: "Python reference: bin()", href: "https://docs.python.org/3/library/functions.html#bin" },
    { label: "Wikipedia: Binary number", href: "https://en.wikipedia.org/wiki/Binary_number" },
  ],
  film: () => {
    const film = new Film();
    const n = 13;
    const width = 4;
    const bits = bitsOf(n, width);
    const places = placeValues(width);
    const asText = bits.join("");
    film.add(
      `Binary uses only the digits 0 and 1. Each place is worth twice the place to its right: ${[...places].reverse().join(", ")} and so on. Here is the binary number ${asText}.`,
      grid([bits], { colLabels: places, rowLabels: [asText] }),
    );
    let total = 0;
    const tones: Record<string, Tone> = {};
    const added: number[] = [];
    for (let i = width - 1; i >= 0; i--) {
      const place = places[i];
      if (bits[i] === 1) {
        total += place;
        added.unshift(place);
      }
      const now = { ...tones, [`0,${i}`]: (bits[i] === 1 ? "lit" : "dim") as Tone };
      film.add(
        bits[i] === 1 ? `The place worth ${place} holds a 1, so add ${place}.` : `The place worth ${place} holds a 0, so add nothing.`,
        grid([bits], { colLabels: places, rowLabels: [asText], tones: now }),
        text("total so far", total, "cool"),
      );
      tones[`0,${i}`] = bits[i] === 1 ? "good" : "dim";
    }
    film.add(
      `Every place holding a 1 is counted: ${added.join(" plus ")} makes ${total}. So ${asText} in binary is ${total} in everyday numbers.`,
      grid([bits], { colLabels: places, rowLabels: [asText], tones }),
      text(asText, total, "good"),
    );
    const a = 12;
    const b = 10;
    const ops: { sign: string; apply: (x: number, y: number) => number; note: string }[] = [
      { sign: "&", apply: (x, y) => x & y, note: "And lines two numbers up place by place. It gives a 1 only in the places where both numbers have a 1." },
      { sign: "|", apply: (x, y) => x | y, note: "Or gives a 1 in every place where either number has a 1, or both do." },
      { sign: "^", apply: (x, y) => x ^ y, note: "Exclusive or, XOR for short, gives a 1 where exactly one of the two has a 1. Where the bits match, it gives 0." },
    ];
    for (const op of ops) {
      const result = op.apply(a, b);
      const rows = [bitsOf(a, width), bitsOf(b, width), bitsOf(result, width)];
      const opTones: Record<string, Tone> = {};
      for (let c = 0; c < width; c++) {
        if (op.apply(rows[0][c], rows[1][c]) === 1) {
          opTones[`0,${c}`] = "lit";
          opTones[`1,${c}`] = "lit";
          opTones[`2,${c}`] = "good";
        }
      }
      film.add(
        op.note,
        grid(rows, { colLabels: places, rowLabels: [String(a), String(b), `${a} ${op.sign} ${b}`], tones: opTones }),
        text("result", result, "good"),
      );
    }
    const wide = 5;
    const widePlaces = placeValues(wide);
    const start = 5;
    const shifts: { sign: string; result: number; note: string }[] = [
      {
        sign: "<<",
        result: start << 1,
        note: `Shifting left by one moves every bit one place left and puts a 0 at the right end. Each 1 is now worth twice as much, so ${start} becomes ${start << 1}.`,
      },
      {
        sign: ">>",
        result: start >> 1,
        note: `Shifting right by one moves every bit one place right. The lowest bit falls off the end and is lost, so ${start} becomes ${start >> 1}: half of ${start}, rounded down.`,
      },
    ];
    for (const shift of shifts) {
      const rows = [bitsOf(start, wide), bitsOf(shift.result, wide)];
      const shiftTones: Record<string, Tone> = {};
      rows.forEach((row, r) =>
        row.forEach((bit, c) => {
          if (bit === 1) shiftTones[`${r},${c}`] = r === 0 ? "lit" : "good";
        }),
      );
      // Shifting right drops the lowest bit: show it as lost.
      if (shift.sign === ">>" && rows[0][wide - 1] === 1) shiftTones[`0,${wide - 1}`] = "hot";
      film.add(
        shift.note,
        grid(rows, { colLabels: widePlaces, rowLabels: [String(start), `${start} ${shift.sign} 1`], tones: shiftTones }),
        text("result", shift.result, "good"),
      );
    }
    return film.frames;
  },
};

/** Python basics added for First Ball and the side tables: variables, errors, classes, binary-numbers. */
export const pythonMore: Primer[] = [variables, errors, classes, binaryNumbers];
