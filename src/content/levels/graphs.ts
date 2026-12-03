import type { Level } from "../types";
import { Film, cells, chars, dict, grid, span, text, tone, type Tone } from "@/lib/viz";

/**
 * Side table: graphs. Things joined to other things: cells of a picture, pieces
 * of a puzzle, rooms of a maze, quests that wait on quests, fields fed by
 * channels, words one letter apart. Every level asks what can be reached, and how.
 */

type Cell = [number, number];
/** Up, down, left, right. Never diagonal. */
const STEPS: Cell[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];
const DIAGONALS: Cell[] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];
const at = (r: number, c: number) => `${r},${c}`;
/** A cell as captions write it: (row,column). */
const named = ([r, c]: Cell) => `(${r},${c})`;
const inside = (g: unknown[][], r: number, c: number) => r >= 0 && r < g.length && c >= 0 && c < g[0].length;
/** Row and column numbers drawn along the edges of a grid. */
const axesOf = (g: unknown[][]) => ({ rowLabels: span(0, g.length - 1), colLabels: span(0, g[0].length - 1) });
/** Tone a list of grid cells the same way. */
const cellTones = (list: Cell[], t: Tone): Record<string, Tone> => Object.fromEntries(list.map(([r, c]) => [at(r, c), t]));

/** "3", "3 and 4", "3, 4 and 5". */
const listOf = (items: (string | number)[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/** "1 step", "3 steps". */
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// ---------------------------------------------------------------- Paint Bucket

const PICTURE = [
  [3, 3, 0, 0],
  [3, 0, 0, 3],
  [3, 3, 0, 3],
  [0, 3, 3, 0],
];

/** Every cell joined to (r0, c0) through cells of the same value. */
function patchOf(img: number[][], r0: number, c0: number): Cell[] {
  const old = img[r0][c0];
  const seen = new Set([at(r0, c0)]);
  const out: Cell[] = [[r0, c0]];
  for (let i = 0; i < out.length; i++) {
    const [r, c] = out[i];
    for (const [dr, dc] of STEPS) {
      const [nr, nc] = [r + dr, c + dc];
      if (inside(img, nr, nc) && img[nr][nc] === old && !seen.has(at(nr, nc))) {
        seen.add(at(nr, nc));
        out.push([nr, nc]);
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------- Puzzle Clumps

const PIECES = 7;
const SNAPS: [number, number][] = [
  [0, 1],
  [2, 3],
  [1, 3],
  [5, 4],
  [3, 0],
];

/** Each piece's linked pieces, smallest first. */
function neighborsOf(n: number, links: [number, number][]): number[][] {
  const out: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of links) {
    out[a].push(b);
    out[b].push(a);
  }
  return out.map((list) => [...new Set(list)].sort((x, y) => x - y));
}

/** The pieces reachable from `from`, with the route to each, found by walking the links. */
function routesFrom(adjacent: number[][], from: number): Map<number, number[]> {
  const routes = new Map<number, number[]>([[from, [from]]]);
  const todo = [from];
  for (let i = 0; i < todo.length; i++) {
    for (const next of adjacent[todo[i]]) {
      if (!routes.has(next)) {
        routes.set(next, [...routes.get(todo[i])!, next]);
        todo.push(next);
      }
    }
  }
  return routes;
}

/** The clumps, each sorted, in order of their smallest piece. */
function clumpsOf(n: number, links: [number, number][]): number[][] {
  const adjacent = neighborsOf(n, links);
  const placed = new Set<number>();
  const clumps: number[][] = [];
  for (let p = 0; p < n; p++) {
    if (placed.has(p)) continue;
    const clump = [...routesFrom(adjacent, p).keys()].sort((x, y) => x - y);
    clump.forEach((q) => placed.add(q));
    clumps.push(clump);
  }
  return clumps;
}

// ---------------------------------------------------------------- Shortest Way Through

const MAZE = [
  [0, 0, 1, 0, 0, 0],
  [1, 0, 0, 0, 1, 0],
  [1, 0, 1, 0, 1, 0],
  [1, 0, 1, 0, 1, 0],
  [1, 0, 0, 0, 1, 0],
];

/** Every route from the top-left to the bottom-right that never visits a cell twice, shortest first. Small mazes only. */
function routesThrough(m: number[][]): Cell[][] {
  const goal = at(m.length - 1, m[0].length - 1);
  const routes: Cell[][] = [];
  const path: Cell[] = [[0, 0]];
  const used = new Set([at(0, 0)]);
  const walk = () => {
    const [r, c] = path[path.length - 1];
    if (at(r, c) === goal) {
      routes.push([...path]);
      return;
    }
    for (const [dr, dc] of STEPS) {
      const [nr, nc] = [r + dr, c + dc];
      if (inside(m, nr, nc) && m[nr][nc] === 0 && !used.has(at(nr, nc))) {
        used.add(at(nr, nc));
        path.push([nr, nc]);
        walk();
        path.pop();
        used.delete(at(nr, nc));
      }
    }
  };
  if (m[0][0] === 0) walk();
  return routes.sort((a, b) => a.length - b.length);
}

/** Walls drawn faded. */
const wallTones = (m: number[][]): Record<string, Tone> =>
  cellTones(
    m.flatMap((row, r) => row.flatMap((v, c): Cell[] => (v === 1 ? [[r, c]] : []))),
    "dim",
  );

// ---------------------------------------------------------------- Quest Order

const QUESTS = 5;
const QUEST_NEEDS: [number, number][] = [
  [2, 0],
  [2, 1],
  [3, 2],
  [4, 3],
  [4, 1],
];

/** For each quest, the quests it needs first, smallest first. */
const needsOf = (n: number, reqs: [number, number][]) =>
  Array.from({ length: n }, (_, a) => [...new Set(reqs.filter(([x]) => x === a).map(([, b]) => b))].sort((x, y) => x - y));

/** For each quest, the quests waiting on it, one entry per requirement. */
const unlocksOf = (n: number, reqs: [number, number][]) => Array.from({ length: n }, (_, b) => reqs.filter(([, y]) => y === b).map(([a]) => a));

/** Finishes quests whenever nothing they need is unfinished. Returns the order, and the quests that never got done. */
function finishQuests(n: number, reqs: [number, number][]) {
  const waiting = Array.from({ length: n }, (_, a) => reqs.filter(([x]) => x === a).length);
  const unlocks = unlocksOf(n, reqs);
  const queue = span(0, n - 1).filter((q) => waiting[q] === 0);
  for (let i = 0; i < queue.length; i++) {
    for (const later of unlocks[queue[i]]) if (--waiting[later] === 0) queue.push(later);
  }
  return { order: queue, stuck: span(0, n - 1).filter((q) => !queue.includes(q)) };
}

/** One loop of requirements, as quests where each waits for the next, or [] if there is none. */
function loopOf(n: number, reqs: [number, number][]): number[] {
  const needs = needsOf(n, reqs);
  const state: number[] = Array(n).fill(0);
  const path: number[] = [];
  const visit = (q: number): number[] => {
    state[q] = 1;
    path.push(q);
    for (const p of needs[q]) {
      if (state[p] === 1) return path.slice(path.indexOf(p));
      if (state[p] === 0) {
        const found = visit(p);
        if (found.length) return found;
      }
    }
    state[q] = 2;
    path.pop();
    return [];
  };
  for (let q = 0; q < n; q++) {
    if (state[q] !== 0) continue;
    const found = visit(q);
    if (found.length) return found;
  }
  return [];
}

// ---------------------------------------------------------------- Watering the Fields

type Channel = [number, number, number];
const FIELDS = 5;
const CHANNELS: Channel[] = [
  [1, 2, 7],
  [1, 3, 2],
  [3, 2, 3],
  [2, 4, 1],
  [3, 5, 9],
  [4, 5, 2],
];

/** The minute each field first gets water, by field number (index 0 unused), or null if never. Fine for a handful of fields. */
function wetTimes(n: number, links: Channel[], start: number): (number | null)[] {
  const best: (number | null)[] = Array(n + 1).fill(null);
  best[start] = 0;
  for (let round = 0; round < n; round++) {
    for (const [a, b, m] of links) {
      const via = best[a];
      if (via !== null && (best[b] === null || via + m < best[b]!)) best[b] = via + m;
    }
  }
  return best;
}

/** Each field's channels out, as a dictionary part. */
const channelDict = (n: number, links: Channel[], tones: Record<string, Tone> = {}) =>
  dict(
    span(1, n).map((f): [number, string] => {
      const out = links.filter(([a]) => a === f);
      return [f, out.length ? out.map(([, b, m]) => `to ${b} in ${m}`).join(", ") : "none"];
    }),
    { label: "field: channels out (to field, in minutes)", tones },
  );

const COUNT_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
/** "Five", for the start of a sentence. */
const Counted = (n: number) => COUNT_WORDS[n][0].toUpperCase() + COUNT_WORDS[n].slice(1);

// ---------------------------------------------------------------- Word Ladder

const LADDER_START = "lamp";
const LADDER_GOAL = "fire";
const LADDER_WORDS = ["lame", "fame", "fare", "fire", "lime", "dime", "dire", "lump"];
const ALPHABET = "abcdefghijklmnopqrstuvwxyz";

/** Allowed words one letter away from `word`, grouped by the position that changed. */
const nextWords = (word: string, allowed: Set<string>): string[][] =>
  [...word].map((_, i) =>
    [...ALPHABET]
      .filter((ch) => ch !== word[i])
      .map((ch) => word.slice(0, i) + ch + word.slice(i + 1))
      .filter((w) => allowed.has(w)),
  );

/** Positions where two words of the same length differ. */
const differences = (a: string, b: string) => span(0, a.length - 1).filter((i) => a[i] !== b[i]);

/** Every chain from start to goal that never repeats a word, shortest first. Small lists only. */
function laddersOf(start: string, goal: string, words: string[]): string[][] {
  const allowed = new Set(words);
  const found: string[][] = [];
  const chain = [start];
  const walk = () => {
    const word = chain[chain.length - 1];
    if (word === goal) {
      found.push([...chain]);
      return;
    }
    for (const next of nextWords(word, allowed).flat()) {
      if (chain.includes(next)) continue;
      chain.push(next);
      walk();
      chain.pop();
    }
  };
  if (allowed.has(goal)) walk();
  return found.sort((x, y) => x.length - y.length);
}

export const graphs: Level[] = [
  {
    id: "flood-fill",
    tier: 2,
    table: "graphs",
    prep: ["grids", "queues", "big-o"],
    title: "Paint Bucket",
    blurb: "Pour a new color into one patch of a picture.",
    fn: "flood_fill",
    starter: `def flood_fill(image, row, col, color):
    # Return the picture after repainting the patch that contains image[row][col].
    pass
`,
    statement: `\`image\` is a picture stored as a list of rows. Each cell holds a whole number that stands for a color. \`row\` and \`col\` pick a starting cell, and \`color\` is a new color.

The starting cell belongs to a **patch**: the starting cell itself, plus every cell you can reach from it by stepping **up, down, left or right**, one cell at a time, landing only on cells of the same color as the starting cell. Cells that touch only at a corner are not connected.

Repaint every cell of that patch with \`color\`, and return the picture.

- Every other cell keeps its color, including cells of the same color that are not connected to the patch.
- If \`color\` is already the color of the starting cell, nothing changes. Return the picture as it is.
- You may change \`image\` itself and return it, or build and return a new picture. Either is accepted.

Pictures can be 200 by 200 cells, and one patch can wind through almost 20,000 of them.`,
    examples: [
      {
        call: "flood_fill([[3, 3, 0, 0], [3, 0, 0, 3], [3, 3, 0, 3], [0, 3, 3, 0]], 1, 1, 5)",
        result: "[[3, 3, 5, 5], [3, 5, 5, 3], [3, 3, 5, 3], [0, 3, 3, 0]]",
        why: "The five joined 0s become 5. The 0 in the bottom-right corner touches them only at a corner, and the 0 in the bottom-left is fenced in by 3s.",
      },
      { call: "flood_fill([[1, 1], [1, 2]], 0, 0, 1)", result: "[[1, 1], [1, 2]]", why: "The patch is already color 1." },
      {
        call: "flood_fill([[4, 4, 4], [4, 2, 4], [4, 4, 4]], 2, 0, 9)",
        result: "[[9, 9, 9], [9, 2, 9], [9, 9, 9]]",
        why: "The 4s form a ring around the 2. The whole ring is one patch.",
      },
    ],
    constraints: [
      "1 <= number of rows, number of columns <= 200",
      "Every color is a whole number from 0 to 1,000.",
      "0 <= row < number of rows, and 0 <= col < number of columns",
      "One patch can be almost 20,000 cells long and only one cell wide.",
    ],
    tests: [
      {
        args: [
          [
            [3, 3, 0, 0],
            [3, 0, 0, 3],
            [3, 3, 0, 3],
            [0, 3, 3, 0],
          ],
          1,
          1,
          5,
        ],
        expected: [
          [3, 3, 5, 5],
          [3, 5, 5, 3],
          [3, 3, 5, 3],
          [0, 3, 3, 0],
        ],
        label: "a patch with a corner neighbor and a fenced-in cell",
      },
      {
        args: [
          [
            [1, 1],
            [1, 2],
          ],
          0,
          0,
          1,
        ],
        expected: [
          [1, 1],
          [1, 2],
        ],
        label: "the new color is the old color",
      },
      {
        args: [
          [
            [4, 4, 4],
            [4, 2, 4],
            [4, 4, 4],
          ],
          2,
          0,
          9,
        ],
        expected: [
          [9, 9, 9],
          [9, 2, 9],
          [9, 9, 9],
        ],
        label: "a ring around another color",
      },
      { args: [[[0]], 0, 0, 6], expected: [[6]], label: "a one-cell picture", hidden: true },
      {
        args: [
          [
            [1, 2, 1],
            [2, 1, 2],
            [1, 2, 1],
          ],
          1,
          1,
          0,
        ],
        expected: [
          [1, 2, 1],
          [2, 0, 2],
          [1, 2, 1],
        ],
        label: "the same color only on the diagonals",
        hidden: true,
      },
      {
        args: [
          [
            [7, 7, 7],
            [7, 7, 7],
          ],
          1,
          2,
          1,
        ],
        expected: [
          [1, 1, 1],
          [1, 1, 1],
        ],
        label: "the whole picture is one patch",
        hidden: true,
      },
      { args: [[[5, 5, 0, 5, 5, 5]], 0, 4, 2], expected: [[5, 5, 0, 2, 2, 2]], label: "a single row", hidden: true },
      { args: [[[1], [1], [1], [0], [1]], 2, 0, 4], expected: [[4], [4], [4], [0], [1]], label: "a single column", hidden: true },
      {
        // Columns 0-189: a one-cell-wide snake of 1s, 19,099 cells long. It runs along every even
        // row and turns at alternate ends. Column 190: a fence of 2s. Columns 191-199: lone 1s in a
        // checkerboard of 2s, which must not be repainted. The fill starts in the middle of the snake.
        argsPy:
          "([[(1 if r % 2 == 0 or c == (189 if r % 4 == 1 else 0) else 0) if c < 190 else (2 if c == 190 or (r + c) % 2 else 1) for c in range(200)] for r in range(199)], 100, 37, 8)",
        expectedPy:
          "[[(8 if r % 2 == 0 or c == (189 if r % 4 == 1 else 0) else 0) if c < 190 else (2 if c == 190 or (r + c) % 2 else 1) for c in range(200)] for r in range(199)]",
        label: "a 199 by 200 picture with a patch 19,099 cells long",
        hidden: true,
      },
    ],
    parSeconds: 360,
    pattern: "graph",
    hints: {
      nudge:
        "Each time you repaint a cell, its neighbors become the only new places the patch can grow. What do you need to keep so you can come back and look around every cell you painted?",
      blueprint: [
        "Read the starting color. If it already equals the new color, return the picture unchanged. Without this check, painted cells still look unpainted and the work never ends.",
        "Paint the starting cell and put its position in a queue: a to-do list of painted cells whose neighbors still need checking. A deque from collections works well.",
        "While the queue is not empty, take a cell from the front and look up, down, left and right. Skip positions outside the picture.",
        "Any neighbor that still holds the starting color is part of the patch. Paint it right away and add it to the queue. Painting it now means it can never be added twice.",
        "When the queue runs out, the patch is fully painted. Return the picture.",
        "Use the queue, or a plain list as a stack, rather than a function that calls itself for each neighbor. A patch almost 20,000 cells long would need almost 20,000 calls inside each other, far past Python's limit of about 1,000.",
      ],
    },
    debrief: {
      summary:
        "The patch grows outward from the starting cell, and each painted cell has its four neighbors checked exactly once. Painting a cell the moment it is found also serves as the visited mark, so every cell of the patch is handled once and nothing outside it is touched. The early return when the colors match is what keeps that mark trustworthy.",
      time: "O(rows * cols)",
      space: "O(rows * cols)",
      interviewTip:
        "Raise the same-color case before you code: what happens if the new color equals the old one? It shows you know that the paint is doing double duty as the visited mark. Then say that the recursive version is shorter but can hit the recursion limit on a long, thin patch, and offer the queue or stack version.",
    },
    demo: () => {
      const film = new Film();
      const pic = PICTURE;
      const [sr, sc, color] = [1, 1, 5];
      const old = pic[sr][sc];
      const patch = patchOf(pic, sr, sc);
      const inPatch = new Set(patch.map(([r, c]) => at(r, c)));
      const axes = axesOf(pic);
      const lit = cellTones(patch, "lit");
      film.add(
        `A small picture. Each number is a color. You are given a starting cell, row ${sr}, column ${sc}, and a new color, ${color}.`,
        grid(pic, { label: "image", ...axes, tones: { [at(sr, sc)]: "lit" } }),
        text("new color", color),
      );
      film.add(
        `The starting cell holds ${old}. Every ${old} you can reach from it, stepping up, down, left or right across other ${old}s, is in its patch: ${patch.length} cells here.`,
        grid(pic, { label: "image", ...axes, tones: lit }),
        text("new color", color),
      );
      pic.forEach((row, r) =>
        row.forEach((v, c) => {
          if (v !== old || inPatch.has(at(r, c))) return;
          const corner = DIAGONALS.some(([dr, dc]) => inPatch.has(at(r + dr, c + dc)));
          film.add(
            corner
              ? `The ${old} at row ${r}, column ${c} touches the patch only at a corner. Corners do not connect, so it keeps its color.`
              : `The ${old} at row ${r}, column ${c} is fenced in by other colors. Same color, but it cannot be reached, so it keeps its color too.`,
            grid(pic, { label: "image", ...axes, tones: { ...lit, [at(r, c)]: "hot" } }),
            text("new color", color),
          );
        }),
      );
      const painted = pic.map((row, r) => row.map((v, c) => (inPatch.has(at(r, c)) ? color : v)));
      film.add(
        `Repaint the patch with ${color} and return the whole picture. Every other cell stays exactly as it was.`,
        grid(painted, { label: "returned image", ...axes, tones: cellTones(patch, "good") }),
        text("new color", color, "good"),
      );
      const same = [
        [1, 1],
        [1, 2],
      ];
      film.add(
        "If the new color is the color the patch already has, nothing changes. Return the picture as it is.",
        grid(same, { label: "image, starting at row 0, column 0", tones: cellTones(patchOf(same, 0, 0), "lit") }),
        text("new color", 1),
        text("returned", "[[1, 1], [1, 2]]", "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const img = PICTURE.map((row) => [...row]);
      const [sr, sc, color] = [1, 1, 5];
      const old = img[sr][sc];
      const inPatch = new Set(patchOf(img, sr, sc).map(([r, c]) => at(r, c)));
      const axes = axesOf(img);
      const tones: Record<string, Tone> = {};
      img.forEach((row, r) => row.forEach((v, c) => v !== old && (tones[at(r, c)] = "dim")));
      const show = (queue: Cell[]) => [
        grid(img, { label: "image", ...axes, tones: { ...tones } }),
        cells(
          queue.map(([r, c]) => at(r, c)),
          { label: "queue: painted cells still to look around, as row,column" },
        ),
        text("starting color", old),
      ];
      film.add(
        `Read the starting color first: ${old}. The new color, ${color}, is different, so there is work to do. Had they been the same, the answer would be the picture as it is.`,
        ...show([]),
      );
      img[sr][sc] = color;
      tones[at(sr, sc)] = "cool";
      const queue: Cell[] = [[sr, sc]];
      film.add(
        `Paint the starting cell ${color} and put it in a queue. The queue holds cells that are painted but whose neighbors have not been checked yet.`,
        ...show(queue),
      );
      let explained = false;
      let quiet = 0;
      while (queue.length) {
        const [r, c] = queue.shift()!;
        tones[at(r, c)] = "lit";
        const added: string[] = [];
        for (const [dr, dc] of STEPS) {
          const [nr, nc] = [r + dr, c + dc];
          if (inside(img, nr, nc) && img[nr][nc] === old) {
            img[nr][nc] = color;
            tones[at(nr, nc)] = "cool";
            queue.push([nr, nc]);
            added.push(named([nr, nc]));
          }
        }
        const corner = DIAGONALS.map(([dr, dc]): Cell => [r + dr, c + dc]).filter(
          ([nr, nc]) => inside(img, nr, nc) && img[nr][nc] === old && !inPatch.has(at(nr, nc)),
        );
        const one = added.length === 1;
        let note: string;
        if (added.length) {
          note = `Take ${named([r, c])} from the front and look up, down, left and right. ${listOf(added)} still ${one ? "holds" : "hold"} ${old}: paint ${one ? "it" : "them"} now and add ${one ? "it" : "them"} to the back.`;
          if (!explained) note += ` A painted cell no longer holds ${old}, so it can never be added twice.`;
          explained = true;
        } else if (corner.length) {
          note = `Take ${named([r, c])}. No neighbor still holds ${old}. The ${old} at ${named(corner[0])} is only diagonal to it, so it is never even checked.`;
        } else {
          note =
            quiet++ === 0
              ? `Take ${named([r, c])}. Its neighbors are other colors, the edge, or already painted. Nothing is added.`
              : `Take ${named([r, c])}. Nothing around it still holds ${old}.`;
        }
        film.add(note, ...show(queue));
        tones[at(r, c)] = "good";
      }
      film.add(
        `The queue is empty, so every ${old} that could be reached has been painted, each one once. The ${old}s that could not be reached are untouched. Return the picture.`,
        ...show([]),
      );
      return film.frames;
    },
  },

  {
    id: "count-groups",
    tier: 3,
    table: "graphs",
    prep: ["graphs", "lists", "big-o"],
    title: "Puzzle Clumps",
    blurb: "Pieces snapped together lift as one. How many clumps are on the table?",
    fn: "count_groups",
    starter: `def count_groups(n, links):
    # Return how many separate clumps the n pieces form.
    pass
`,
    statement: `You are putting a jigsaw puzzle together. There are \`n\` pieces, numbered \`0\` to \`n - 1\`. Each entry \`[a, b]\` in \`links\` records that you snapped piece \`a\` to piece \`b\`.

Pieces that are snapped together, directly or through a run of other pieces, lift off the table as one **clump**. If 0 is snapped to 1 and 1 is snapped to 4, then 0, 1 and 4 are one clump, even though 0 and 4 never touch.

Return how many separate clumps there are.

- A piece with no links is a clump of its own.
- \`links\` can be empty.
- The same pair can appear more than once, in either order.
- A link can join two pieces that are already in the same clump. That changes nothing.
- \`a\` and \`b\` are always two different pieces.

There can be 100,000 pieces and 100,000 links, and the links can form a single chain tens of thousands of pieces long.`,
    examples: [
      {
        call: "count_groups(7, [[0, 1], [2, 3], [1, 3], [5, 4], [3, 0]])",
        result: "3",
        why: "0, 1, 2 and 3 are one clump, 4 and 5 are another, and 6 is on its own.",
      },
      { call: "count_groups(4, [])", result: "4", why: "No links, so every piece is its own clump." },
      {
        call: "count_groups(5, [[3, 4], [0, 1], [4, 0], [1, 3]])",
        result: "2",
        why: "0, 1, 3 and 4 are one clump and 2 is on its own. The last link joins two pieces that were already together.",
      },
    ],
    constraints: ["1 <= n <= 100,000", "0 <= len(links) <= 100,000", "0 <= a, b < n, and a != b"],
    tests: [
      {
        args: [
          7,
          [
            [0, 1],
            [2, 3],
            [1, 3],
            [5, 4],
            [3, 0],
          ],
        ],
        expected: 3,
        label: "three clumps, one of them a single piece",
      },
      { args: [4, []], expected: 4, label: "no links at all" },
      {
        args: [
          5,
          [
            [3, 4],
            [0, 1],
            [4, 0],
            [1, 3],
          ],
        ],
        expected: 2,
        label: "a link inside a clump changes nothing",
      },
      { args: [1, []], expected: 1, label: "a single piece", hidden: true },
      {
        args: [
          6,
          [
            [1, 2],
            [2, 1],
            [1, 2],
            [4, 5],
          ],
        ],
        expected: 4,
        label: "the same pair listed three times",
        hidden: true,
      },
      {
        args: [
          8,
          [
            [0, 1],
            [1, 2],
            [2, 3],
            [4, 5],
            [5, 6],
            [6, 7],
            [3, 4],
          ],
        ],
        expected: 1,
        label: "two long clumps joined by the last link",
        hidden: true,
      },
      {
        args: [
          6,
          [
            [0, 1],
            [1, 2],
            [2, 0],
            [3, 4],
            [4, 5],
            [5, 3],
            [0, 2],
          ],
        ],
        expected: 2,
        label: "links that go around in loops",
        hidden: true,
      },
      {
        // Three chains of about 16,667 pieces, each linked in a different direction, then 45,000
        // links back and forth between the far ends of two of them, then 5,000 separate pairs.
        // Clumps: the first chain, the other two joined, 5,000 pairs, 40,000 loose pieces.
        argsPy:
          "(100000, [[i, i + 1] for i in range(16666)] + [[i + 1, i] for i in range(16667, 33333)] + [[i, i - 1] for i in range(49999, 33334, -1)] + [[16667, 49999] if j % 2 else [49999, 16667] for j in range(45000)] + [[50000 + 2 * k, 50001 + 2 * k] for k in range(5000)])",
        expected: 45002,
        label: "chains of 16,000 pieces and 100,000 links",
        hidden: true,
      },
      {
        argsPy: "(100000, [[i * 7919 % 100000, (i * 7919 + 1 + i * 31 % 99999) % 100000] for i in range(100000)])",
        expected: 4,
        label: "100,000 links in scrambled order",
        hidden: true,
      },
    ],
    parSeconds: 600,
    pattern: "unionfind",
    hints: {
      nudge:
        "You never need the whole shape of a clump, only which clump each piece is in. If every clump had one piece that speaks for it, how would you tell whether two pieces already share a clump?",
      blueprint: [
        "Give every piece a leader. At the start each piece leads itself, so keep a list where leader[i] is i, and a count of clumps that starts at n.",
        "To find which clump a piece is in, follow leaders upward until you reach a piece that leads itself. That piece is the clump's top leader.",
        "For each link, find the top leaders of both pieces. If they are the same, the pieces are already in one clump, so skip the link.",
        "If they differ, merge the two clumps: make one top leader follow the other, and subtract 1 from the count.",
        "Keep the walks short. Put the smaller clump under the bigger one (track sizes in a second list), and while walking upward, point each piece you pass at its grandparent. Without this, a long chain makes every walk cross the whole chain.",
        "Write the upward walk as a loop, not a function that calls itself. When every link has been read, return the count.",
      ],
    },
    debrief: {
      summary:
        "Each clump is a small tree of leaders, and two pieces share a clump exactly when their walks upward end at the same top leader. A merge is one change to the list, and the count drops by one for every link that joins two different clumps. Putting small clumps under big ones and shortening paths as you walk keep every walk to a handful of steps. Another way that also passes: build a list of neighbors for each piece and run a search with a queue from every piece not yet visited, counting how many searches you start.",
      time: "close to O(n + links)",
      space: "O(n)",
      interviewTip:
        "Name the structure: union-find, also called disjoint set union. Interviewers like to hear its two tricks by name, union by size and path compression, and that together they make each operation close to constant time. Then say when you would pick it over a graph search: when links arrive one at a time and you need the clump count after each one.",
    },
    demo: () => {
      const film = new Film();
      const adjacent = neighborsOf(PIECES, SNAPS);
      const clumps = clumpsOf(PIECES, SNAPS);
      const names = "ABCDEFG";
      const nameOf: string[] = [];
      clumps.forEach((clump, k) => clump.forEach((p) => (nameOf[p] = names[k])));
      const linkCells = SNAPS.map(([a, b]) => `${a}-${b}`);
      const snappedTo = (lit: number[] = []) =>
        dict(
          adjacent.map((list, p): [number, string] => [p, list.length ? list.join(", ") : "nothing"]),
          { label: "each piece is snapped to", tones: Object.fromEntries(lit.map((p) => [String(p), "lit" as Tone])) },
        );
      film.add(
        `${Counted(PIECES)} puzzle pieces, numbered 0 to ${PIECES - 1}. Each link says two pieces were snapped together. The dictionary lists every piece's direct partners.`,
        cells(linkCells, { label: "links" }),
        snappedTo(),
      );
      const shown: string[] = Array(PIECES).fill("?");
      clumps.forEach((clump, k) => {
        clump.forEach((p) => (shown[p] = names[k]));
        let note: string;
        if (clump.length === 1) {
          note = `Piece ${clump[0]} has no links at all. A piece on its own is a clump too: clump ${names[k]}.`;
        } else {
          // Find two pieces in the clump that never touch, to show a join through other pieces.
          const far = clump.flatMap((a) => clump.filter((b) => b > a && !adjacent[a].includes(b)).map((b) => [a, b]))[0];
          const via = far ? routesFrom(adjacent, far[0]).get(far[1])!.slice(1, -1) : [];
          note = far
            ? `Pieces ${listOf(clump)} are clump ${names[k]}. ${far[0]} and ${far[1]} never touch, but ${far[0]} reaches ${far[1]} through ${listOf(via)}, so all ${clump.length} lift together.`
            : `Pieces ${listOf(clump)} are snapped to each other directly. That is clump ${names[k]}.`;
        }
        film.add(note, snappedTo(clump), cells(shown, { label: "clump of each piece", index: true, tones: tone(clump, "lit") }));
      });
      const repeat = SNAPS.findIndex(([a, b], i) => clumpsOf(PIECES, SNAPS.slice(0, i)).some((cl) => cl.includes(a) && cl.includes(b)));
      if (repeat >= 0) {
        const [a, b] = SNAPS[repeat];
        film.add(
          `The link ${a}-${b} joins two pieces that were already in the same clump by then. It changes nothing.`,
          cells(linkCells, { label: "links", tones: { [repeat]: "hot" } }),
          cells(nameOf, { label: "clump of each piece", index: true, tones: { [a]: "lit", [b]: "lit" } }),
        );
      }
      film.add(
        `Every piece belongs to exactly one clump, and there are ${clumps.length} of them. Return ${clumps.length}.`,
        cells(nameOf, { label: "clump of each piece", index: true, tones: tone(span(0, PIECES - 1), "good") }),
        text("answer", clumps.length, "good"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const leader = span(0, PIECES - 1);
      const size: number[] = Array(PIECES).fill(1);
      let clumps = PIECES;
      const linkCells = SNAPS.map(([a, b]) => `${a}-${b}`);
      // k is the link being read; -1 before the first, linkCells.length after the last.
      const show = (k: number, tones: Record<number, Tone>, done = false, leaders = leader) => [
        cells(linkCells, { label: "links", tones: { ...tone(span(0, Math.min(k, linkCells.length) - 1), "dim"), ...(k >= 0 && k < linkCells.length ? { [k]: "lit" as const } : {}) } }),
        cells(leaders, { label: "leader of each piece", index: true, tones }),
        text("clumps", clumps, done ? "good" : undefined),
      ];
      /** The pieces passed on the way up, before any shortening. */
      const chainOf = (x: number) => {
        const chain = [x];
        while (leader[chain[chain.length - 1]] !== chain[chain.length - 1]) chain.push(leader[chain[chain.length - 1]]);
        return chain;
      };
      /** Walks up with path halving. Returns the top leader and the pieces that were re-pointed. */
      const find = (x: number) => {
        const moved: number[] = [];
        while (leader[x] !== x) {
          if (leader[leader[x]] !== leader[x]) {
            leader[x] = leader[leader[x]];
            moved.push(x);
          }
          x = leader[x];
        }
        return { top: x, moved };
      };
      const walkText = (chain: number[]) =>
        chain.length === 1 ? `${chain[0]} leads itself` : `${chain.join(" to ")}, which leads itself`;
      film.add(
        `Give every piece a leader, shown under it. At the start each piece leads itself, so there are ${PIECES} clumps. Then read the links in order.`,
        ...show(-1, {}),
      );
      SNAPS.forEach(([a, b], k) => {
        const chainA = chainOf(a);
        const chainB = chainOf(b);
        const walked = { ...tone(chainA, "lit"), ...tone(chainB, "lit") };
        const before = [...leader];
        const ra = find(a);
        const rb = find(b);
        const same = ra.top === rb.top;
        film.add(
          `Link ${a}-${b}. Walk up from ${a}: ${walkText(chainA)}. From ${b}: ${walkText(chainB)}. ${same ? "The same top leader, so these pieces are already in one clump." : "Two different top leaders, so two clumps meet."}`,
          ...show(k, { ...walked, [ra.top]: "cool", [rb.top]: "cool" }, false, before),
        );
        const moved = [...ra.moved, ...rb.moved];
        if (same) {
          film.add(
            moved.length
              ? `Nothing to join. One thing did change on the way up: ${listOf(moved)} now ${moved.length === 1 ? "points" : "point"} straight at ${ra.top}, so the next walk from there is a single step.`
              : `Nothing to join. The count stays at ${clumps}.`,
            ...show(k, { ...tone(moved, "good") }),
          );
          return;
        }
        let [big, small] = [ra.top, rb.top];
        if (size[big] < size[small]) [big, small] = [small, big];
        const equal = size[big] === size[small];
        const smallSize = size[small];
        const bigSize = size[big];
        leader[small] = big;
        size[big] += size[small];
        clumps--;
        film.add(
          equal
            ? `Join them. Both clumps have ${plural(bigSize, "piece")}, so either leader can go under the other. Set the leader of ${small} to ${big}. One fewer clump: ${clumps}.`
            : `Join them. The clump led by ${small} has ${plural(smallSize, "piece")} and the one led by ${big} has ${bigSize}. The smaller goes under the bigger, which keeps walks short: ${small} now follows ${big}. Clumps: ${clumps}.`,
          ...show(k, { [small]: "good", [big]: "cool" }),
        );
      });
      film.add(
        `Every link has been read. ${clumps} clumps are left, one for each piece that still leads itself: ${listOf(leader.filter((p, i) => p === i))}. Return ${clumps}.`,
        ...show(
          linkCells.length,
          tone(
            leader.flatMap((p, i) => (p === i ? [i] : [])),
            "good",
          ),
          true,
        ),
      );
      return film.frames;
    },
  },

  {
    id: "maze-shortest-path",
    tier: 3,
    table: "graphs",
    prep: ["grids", "queues", "sets"],
    title: "Shortest Way Through",
    blurb: "Count the fewest steps from one corner of the maze to the other.",
    fn: "shortest_path",
    starter: `def shortest_path(maze):
    # Return the fewest steps from the top-left cell to the bottom-right cell, or -1.
    pass
`,
    statement: `\`maze\` is a grid given as a list of rows. Every cell is \`0\` for open floor or \`1\` for wall.

You start on the top-left cell and want to reach the bottom-right cell. One **step** moves you to the next cell up, down, left or right. You cannot move diagonally, step onto a wall, or leave the grid.

Return the fewest steps it takes to get from the start to the bottom-right cell.

- Return \`-1\` if there is no way through.
- Return \`-1\` if the start or the bottom-right cell is a wall.
- A maze of one open cell is already finished: return \`0\`.

A maze can have many routes through it, and the best one may have to move away from the exit before it comes back. Mazes can be 200 by 200 cells.`,
    examples: [
      {
        call: "shortest_path([[0, 0, 1, 0, 0, 0], [1, 0, 0, 0, 1, 0], [1, 0, 1, 0, 1, 0], [1, 0, 1, 0, 1, 0], [1, 0, 0, 0, 1, 0]])",
        result: "11",
        why: "Right, down, right twice, up to the top row, right twice, then down the right edge. The route down the left corridor takes 17.",
      },
      { call: "shortest_path([[0, 1, 0], [1, 0, 0], [0, 0, 0]])", result: "-1", why: "Walls on both sides of the start." },
      { call: "shortest_path([[0]])", result: "0" },
    ],
    constraints: [
      "1 <= number of rows, number of columns <= 200",
      "Every cell is the integer 0 or 1.",
      "The best route can be thousands of steps long.",
    ],
    tests: [
      {
        args: [
          [
            [0, 0, 1, 0, 0, 0],
            [1, 0, 0, 0, 1, 0],
            [1, 0, 1, 0, 1, 0],
            [1, 0, 1, 0, 1, 0],
            [1, 0, 0, 0, 1, 0],
          ],
        ],
        expected: 11,
        label: "two routes of different lengths",
      },
      {
        args: [
          [
            [0, 1, 0],
            [1, 0, 0],
            [0, 0, 0],
          ],
        ],
        expected: -1,
        label: "the start is walled in",
      },
      { args: [[[0]]], expected: 0, label: "a one-cell maze" },
      {
        args: [
          [
            [1, 0, 0],
            [0, 0, 0],
          ],
        ],
        expected: -1,
        label: "the start is a wall",
        hidden: true,
      },
      {
        args: [
          [
            [0, 0],
            [0, 1],
          ],
        ],
        expected: -1,
        label: "the exit is a wall",
        hidden: true,
      },
      { args: [[[0, 0, 0, 0, 0, 0, 0]]], expected: 6, label: "a single row", hidden: true },
      {
        args: [
          [
            [0, 1, 1, 1, 0, 1, 0],
            [0, 1, 0, 0, 0, 0, 0],
            [0, 0, 0, 1, 0, 1, 0],
            [0, 1, 0, 0, 0, 1, 0],
            [0, 0, 1, 0, 1, 1, 0],
            [0, 1, 1, 0, 1, 1, 0],
          ],
        ],
        expected: 13,
        label: "the short route has to move up, away from the exit",
        hidden: true,
      },
      { argsPy: "([[0] * 12 for _ in range(12)],)", expected: 22, label: "a wide-open 12 by 12 room", hidden: true },
      {
        // Walls every fourth row, each with a 2-cell gap at alternate ends, so the route snakes
        // back and forth. Each 3-row corridor has pillars in its middle row, which multiplies the
        // number of equally short routes far beyond what trying them one by one could finish.
        argsPy:
          "([[1 if (r % 4 == 3 and (c < 148 if r // 4 % 2 == 0 else c > 1)) or (r % 4 == 1 and c % 6 == 3) else 0 for c in range(150)] for r in range(150)],)",
        expected: 5590,
        label: "a 150 by 150 maze whose best route is 5,590 steps",
        hidden: true,
      },
      {
        // A grid of pillars, with the exit's two neighbors walled off.
        argsPy:
          "([[1 if (r % 2 and c % 2 and (r, c) != (199, 199)) or (r, c) in ((198, 199), (199, 198)) else 0 for c in range(200)] for r in range(200)],)",
        expected: -1,
        label: "a 200 by 200 maze with the exit sealed off",
        hidden: true,
      },
    ],
    parSeconds: 600,
    pattern: "graph",
    hints: {
      nudge:
        "Picture water poured in at the start, spreading one cell per second in every open direction. Which cells are wet after 1 second, after 2, after 3, and when does the exit get wet?",
      blueprint: [
        "Check the corners first. If either is a wall, return -1.",
        "Make a grid of step counts filled with -1, meaning not reached yet, and set the start to 0. Put the start in a queue (a deque).",
        "Take cells from the front of the queue. For each one, look up, down, left and right for cells that are inside the grid, open, and not reached yet.",
        "Give each of those the current cell's count plus 1 and add it to the back of the queue. Record it at once, so no cell is queued twice.",
        "The queue hands cells back in the order they were reached, which is the order of their distance. So the first count the exit receives is the answer.",
        "If the queue runs empty before the exit is reached, return -1. A one-cell maze is handled by the same steps: the start is the exit, at 0.",
      ],
    },
    debrief: {
      summary:
        "This is breadth-first search. A queue releases cells in the order they were found, so every cell 1 step away is handled before any cell 2 steps away, and so on outward. The first time a cell is reached is therefore along a shortest route, and recording it then means it is never queued again. Each cell is handled once, so a 200 by 200 maze takes a fraction of a second, while trying routes one by one never finishes.",
      time: "O(rows * cols)",
      space: "O(rows * cols)",
      interviewTip:
        "Say why a depth-first search is the wrong tool here: it finds a route, not the shortest one. Breadth-first search gives shortest paths when every step costs the same. Add that if steps had different costs you would switch to a heap, which shows you know where this method stops working.",
    },
    demo: () => {
      const film = new Film();
      const m = MAZE;
      const axes = axesOf(m);
      const walls = wallTones(m);
      const exit: Cell = [m.length - 1, m[0].length - 1];
      const routes = routesThrough(m);
      const best = routes[0];
      const worst = routes[routes.length - 1];
      const ups = best.filter(([r], i) => i > 0 && r < best[i - 1][0]).length;
      film.add(
        "A maze seen from above: 0 is open floor and 1 is wall. You start in the top-left corner and want to reach the bottom-right corner.",
        grid(m, { label: "maze", ...axes, tones: { ...walls, "0,0": "lit", [at(...exit)]: "lit" } }),
      );
      film.add(
        `One way through: down the long corridor on the left, along the bottom, back up to the top row, then down the right edge. That route takes ${worst.length - 1} steps.`,
        grid(m, { label: "maze", ...axes, tones: { ...walls, ...cellTones(worst, "cool") } }),
        text("steps", worst.length - 1),
      );
      film.add(
        `A shorter way climbs back to the top row sooner. It has to step up ${ups === 1 ? "once" : `${ups} times`}, away from the exit, and it takes ${best.length - 1} steps.`,
        grid(m, { label: "maze", ...axes, tones: { ...walls, ...cellTones(best, "lit") } }),
        text("steps", best.length - 1),
      );
      film.add(
        `A step is one move up, down, left or right, never diagonal and never onto a wall. These are the only ${plural(routes.length, "route")}, and the fewest steps is ${best.length - 1}. Return ${best.length - 1}.`,
        grid(m, { label: "maze", ...axes, tones: { ...walls, ...cellTones(best, "good") } }),
        text("answer", best.length - 1, "good"),
      );
      const boxed = [
        [0, 1, 0],
        [1, 0, 0],
        [0, 0, 0],
      ];
      film.add(
        "Sometimes there is no way through. Here the start is boxed in by walls, so the answer is -1. It is also -1 when either corner is itself a wall.",
        grid(boxed, { label: "maze", tones: { ...wallTones(boxed), "0,0": "hot" } }),
        text("answer", -1, "hot"),
      );
      film.add("A maze of one open cell starts on the exit. That is 0 steps.", grid([[0]], { label: "maze", tones: { "0,0": "good" } }), text("answer", 0, "good"));
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const m = MAZE;
      const [rows, cols] = [m.length, m[0].length];
      const axes = axesOf(m);
      const walls = wallTones(m);
      const steps = m.map((row) => row.map(() => -1));
      const board = () => m.map((row, r) => row.map((v, c): string | number => (v === 1 ? "#" : steps[r][c] >= 0 ? steps[r][c] : ".")));
      const show = (tones: Record<string, Tone>, queue: Cell[]) => [
        grid(board(), { label: "steps from the start (# wall, . not reached)", ...axes, tones: { ...walls, ...tones } }),
        cells(
          queue.map(([r, c]) => at(r, c)),
          { label: "queue, front first (row,column)" },
        ),
      ];
      steps[0][0] = 0;
      let layer: Cell[] = [[0, 0]];
      const done: Cell[] = [];
      film.add(
        "Mark the start 0 and put it in a queue. A queue hands cells back in the order they went in, so cells near the start always come out before cells farther away.",
        ...show({ "0,0": "cool" }, layer),
      );
      for (let d = 0; layer.length; d++) {
        const next: Cell[] = [];
        const twice: Cell[] = [];
        const deadEnds: Cell[] = [];
        for (const [r, c] of layer) {
          let found = 0;
          for (const [dr, dc] of STEPS) {
            const [nr, nc] = [r + dr, c + dc];
            if (!inside(m, nr, nc) || m[nr][nc] === 1) continue;
            if (steps[nr][nc] < 0) {
              steps[nr][nc] = d + 1;
              next.push([nr, nc]);
              found++;
            } else if (steps[nr][nc] === d + 1) {
              twice.push([nr, nc]);
            }
          }
          if (!found) deadEnds.push([r, c]);
        }
        const exitReached = steps[rows - 1][cols - 1] >= 0;
        const taken = `At ${plural(d, "step")}: ${listOf(layer.map(named))} ${layer.length === 1 ? "comes" : "come"} off the queue.`;
        const fresh = next.length === 1 ? `New neighbor ${named(next[0])} gets ${d + 1}.` : `New neighbors ${listOf(next.map(named))} get ${d + 1}.`;
        let note: string;
        if (exitReached) {
          note = `${taken} The exit is next to ${layer.length === 1 ? "it" : "one of them"}, so the exit gets ${d + 1}.`;
        } else if (d === 0) {
          note = `Take the start off the front. Its open, unmarked neighbors are 1 step away: ${listOf(next.map(named))}. Write the count in a cell the moment it joins the queue, so no cell is queued twice.`;
        } else {
          note = `${taken} ${fresh}`;
          if (twice.length) note += ` ${named(twice[0])} is next to two of them. The first marks it, the second skips it.`;
          else if (deadEnds.length) note += ` ${listOf(deadEnds.map(named))} ${deadEnds.length === 1 ? "is a dead end" : "are dead ends"}.`;
        }
        film.add(note, ...show({ ...cellTones(done, "good"), ...cellTones(layer, "lit"), ...cellTones(next, "cool") }, next));
        done.push(...layer);
        if (exitReached) break;
        layer = next;
      }
      const answer = steps[rows - 1][cols - 1];
      film.add(
        `The exit is marked ${answer}. Cells were reached in order of distance, so nothing can reach it in fewer steps. Return ${answer}. Had the queue run empty first, the answer would be -1.`,
        ...show({ ...cellTones(done, "good"), [at(rows - 1, cols - 1)]: "good" }, []),
      );
      return film.frames;
    },
  },

  {
    id: "course-schedule",
    tier: 4,
    table: "graphs",
    prep: ["graphs", "queues", "big-o"],
    title: "Locked Quests",
    blurb: "Some quests unlock only after others. Can every quest be finished?",
    fn: "can_finish",
    starter: `def can_finish(n, requirements):
    # Return True if all n quests can be finished in some order, otherwise False.
    pass
`,
    statement: `A game has \`n\` quests, numbered \`0\` to \`n - 1\`. Some quests stay locked until others are finished. Each entry \`[a, b]\` in \`requirements\` means quest \`b\` must be finished before quest \`a\` unlocks.

You finish quests one at a time, and a quest can be started once everything it requires is finished. Return \`True\` if some order finishes every quest, and \`False\` if none does.

- A quest with no requirements can be done at any time.
- The answer is \`False\` when requirements loop back on themselves. If 0 needs 1, 1 needs 2 and 2 needs 0, none of the three can ever start.
- A quest that requires itself, like \`[4, 4]\`, can never start.
- The same requirement can be listed more than once.
- Return only \`True\` or \`False\`, not the order.

There can be 50,000 quests standing in one long line, each needing the one before it, and up to 100,000 requirements.`,
    examples: [
      {
        call: "can_finish(5, [[2, 0], [2, 1], [3, 2], [4, 3], [4, 1]])",
        result: "True",
        why: "One order that works: 0, 1, 2, 3, 4.",
      },
      { call: "can_finish(2, [[0, 1], [1, 0]])", result: "False", why: "Each quest waits for the other." },
      { call: "can_finish(3, [])", result: "True" },
    ],
    constraints: ["1 <= n <= 50,000", "0 <= len(requirements) <= 100,000", "0 <= a, b < n"],
    tests: [
      {
        args: [
          5,
          [
            [2, 0],
            [2, 1],
            [3, 2],
            [4, 3],
            [4, 1],
          ],
        ],
        expected: true,
        label: "requirements that can all be met",
      },
      {
        args: [
          2,
          [
            [0, 1],
            [1, 0],
          ],
        ],
        expected: false,
        label: "two quests waiting on each other",
      },
      { args: [3, []], expected: true, label: "no requirements at all" },
      {
        args: [
          7,
          [
            [1, 0],
            [2, 1],
            [3, 2],
            [4, 3],
            [2, 4],
            [6, 5],
          ],
        ],
        expected: false,
        label: "a loop of three behind a free start",
        hidden: true,
      },
      {
        args: [
          3,
          [
            [0, 1],
            [2, 2],
          ],
        ],
        expected: false,
        label: "a quest that requires itself",
        hidden: true,
      },
      {
        args: [
          3,
          [
            [1, 0],
            [1, 0],
            [2, 1],
            [2, 1],
          ],
        ],
        expected: true,
        label: "every requirement listed twice",
        hidden: true,
      },
      {
        args: [
          6,
          [
            [1, 0],
            [2, 0],
            [3, 1],
            [3, 2],
            [4, 3],
            [5, 3],
            [5, 1],
          ],
        ],
        expected: true,
        label: "several quests share a requirement",
        hidden: true,
      },
      {
        argsPy: "(50000, [[i + 1, i] for i in range(49998, -1, -1)])",
        expected: true,
        label: "50,000 quests in one long line",
        hidden: true,
      },
      {
        argsPy: "(30000, [[i + 1, i] for i in range(29999)] + [[0, 29999]])",
        expected: false,
        label: "a 30,000-quest line that loops back to its start",
        hidden: true,
      },
      {
        // Every quest a needs five quests with bigger numbers, so 19999 first and 0 last always works.
        argsPy: "(20000, [[a, a + 1 + (a * 7 + k * 13) % (20000 - a - 1)] for k in range(5) for a in range(19999)] + [[19998, 19999]] * 5)",
        expected: true,
        label: "20,000 quests and 100,000 requirements",
        hidden: true,
      },
    ],
    parSeconds: 840,
    pattern: "toposort",
    hints: {
      nudge:
        "Some quests can be done right now because they wait for nothing, and finishing one may free others. What would you keep count of to know the moment a quest becomes free?",
      blueprint: [
        "For each quest, keep a list of the quests waiting on it and a count of how many requirements it has. A requirement [a, b] adds a to b's list and adds 1 to a's count.",
        "Put every quest whose count is 0 into a queue. These can be done right away.",
        "Take a quest from the queue and add 1 to a finished total. For each quest waiting on it, subtract 1 from that quest's count.",
        "When a count reaches 0, that quest is free. Add it to the queue.",
        "When the queue is empty, return whether the finished total equals n. Quests in a loop never reach 0, so they are never finished.",
        "Keep everything in loops over lists. A search that calls itself once per quest would go 50,000 calls deep on the long line and crash.",
      ],
    },
    debrief: {
      summary:
        "This is a topological sort, done by counting. A quest can go once its count of unmet requirements reaches zero, and finishing it lowers the counts of the quests behind it. Quests on a loop each wait on another quest of the same loop, so none of their counts ever reaches zero and the finished total falls short of n. Each quest and each requirement is handled once.",
      time: "O(n + len(requirements))",
      space: "O(n + len(requirements))",
      interviewTip:
        "Say that this is cycle detection in a directed graph. Offer both standard answers: counting requirements and releasing quests as their counts reach zero, or a depth-first search that marks quests as in progress and done. Point out that the depth-first version needs those three states, not two, or a shared requirement looks like a loop.",
    },
    demo: () => {
      const film = new Film();
      const reqCells = (reqs: [number, number][], hot: number[] = []) =>
        cells(
          reqs.map(([a, b]) => `[${a}, ${b}]`),
          { label: "requirements", tones: tone(hot, "hot") },
        );
      const needDict = (reqs: [number, number][], tones: Record<string, Tone> = {}) =>
        dict(
          needsOf(QUESTS, reqs).map((list, q): [number, string] => [q, list.length ? list.join(", ") : "nothing"]),
          { label: "quest: what it needs first", tones },
        );
      const keys = (qs: number[], t: Tone) => Object.fromEntries(qs.map((q) => [String(q), t])) as Record<string, Tone>;
      film.add(
        `${Counted(QUESTS)} quests. A pair [a, b] means quest b must be finished before quest a unlocks. The dictionary shows what each quest needs.`,
        reqCells(QUEST_NEEDS),
        needDict(QUEST_NEEDS),
      );
      const needs = needsOf(QUESTS, QUEST_NEEDS);
      const free = span(0, QUESTS - 1).filter((q) => needs[q].length === 0);
      film.add(`Quests ${listOf(free)} need nothing, so they can be done at any time.`, reqCells(QUEST_NEEDS), needDict(QUEST_NEEDS, keys(free, "good")));
      const { order } = finishQuests(QUESTS, QUEST_NEEDS);
      const busiest = span(0, QUESTS - 1).reduce((best, q) => (needs[q].length > needs[best].length ? q : best), 0);
      film.add(
        `One order that works: ${order.join(", ")}. Each quest comes after everything it needs. For example, ${busiest} comes after ${listOf(needs[busiest])}.`,
        cells(order, { label: "an order that works", tones: { [order.indexOf(busiest)]: "lit", ...tone(needs[busiest].map((q) => order.indexOf(q)), "cool") } }),
        needDict(QUEST_NEEDS, { [String(busiest)]: "lit" }),
      );
      film.add(
        "So the answer is True. You return only True or False, never the order, and it does not matter if other orders work too.",
        cells(order, { label: "an order that works", tones: tone(span(0, QUESTS - 1), "good") }),
        text("answer", "True", "good"),
      );
      const looped: [number, number][] = [...QUEST_NEEDS, [0, 3]];
      const loop = loopOf(QUESTS, looped);
      const waits = loop.map((q, i) => `${q} waits for ${loop[(i + 1) % loop.length]}`);
      film.add(
        `Now add one more requirement, [0, 3]. Then ${listOf(waits)}. None of these quests can ever go first.`,
        reqCells(looped, [looped.length - 1]),
        needDict(looped, keys(loop, "hot")),
      );
      const { stuck } = finishQuests(QUESTS, looped);
      const behind = stuck.filter((q) => !loop.includes(q));
      film.add(
        `${behind.length ? `Quest ${listOf(behind)} needs a quest in that loop, so it is stuck too. ` : ""}Not every quest can be finished, so the answer is False.`,
        needDict(looped, keys(stuck, "hot")),
        text("answer", "False", "hot"),
      );
      film.add(
        "The smallest loop is a quest that needs itself, like [4, 4]. That alone makes the answer False.",
        reqCells([[4, 4]], [0]),
        text("answer", "False", "hot"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const walk = (reqs: [number, number][], opening: (left: number[]) => [string, number]) => {
        const unlocks = unlocksOf(QUESTS, reqs);
        const left = Array.from({ length: QUESTS }, (_, a) => reqs.filter(([x]) => x === a).length);
        let finished = 0;
        const done: number[] = [];
        const show = (queue: number[], tones: Record<number, Tone>, total: Tone | undefined = undefined) => [
          dict(
            unlocks.map((list, q): [number, string] => [q, list.length ? list.join(", ") : "nothing"]),
            { label: "quest: quests waiting on it" },
          ),
          cells(left, { label: "requirements left", index: true, tones: { ...tone(done, "dim"), ...tones } }),
          cells(queue, { label: "queue of free quests" }),
          text("finished", `${finished} of ${QUESTS}`, total),
        ];
        const [note, focus] = opening(left);
        film.add(note, ...show([], { [focus]: "lit" }));
        const queue = span(0, QUESTS - 1).filter((q) => left[q] === 0);
        film.add(
          queue.length === 1
            ? `Only quest ${queue[0]} has a count of 0. It needs nothing, so it goes into a queue.`
            : `Quests with a count of 0 need nothing. Put them in a queue: ${listOf(queue)}.`,
          ...show(queue, tone(queue, "good")),
        );
        while (queue.length) {
          const q = queue.shift()!;
          finished++;
          done.push(q);
          const freed: number[] = [];
          const lowered: string[] = [];
          for (const later of unlocks[q]) {
            left[later]--;
            if (left[later] === 0) {
              queue.push(later);
              freed.push(later);
            }
          }
          for (const later of new Set(unlocks[q])) if (left[later] > 0) lowered.push(`${later} drops to ${left[later]}`);
          const parts = [
            ...(freed.length ? [`${listOf(freed)} ${freed.length === 1 ? "drops" : "drop"} to 0 and ${freed.length === 1 ? "joins" : "join"} the queue`] : []),
            ...lowered,
          ];
          film.add(
            `Finish quest ${q}. ${unlocks[q].length ? `Count down every quest waiting on it: ${parts.join("; ")}.` : "Nothing waits on it."}`,
            ...show([...queue], { [q]: "lit", ...tone(freed, "good"), ...tone(unlocks[q].filter((x) => left[x] > 0), "cool") }),
          );
        }
        return { finished, show, left };
      };
      const first = walk(QUEST_NEEDS, (left) => {
        const q = left.indexOf(Math.max(...left));
        return [`For each quest, list the quests waiting on it, and count how many requirements it has. Quest ${q} needs ${plural(left[q], "quest")}, so its count starts at ${left[q]}.`, q];
      });
      film.add(`The queue is empty and all ${QUESTS} quests are finished. Return True.`, ...first.show([], {}, "good"));
      const looped: [number, number][] = [...QUEST_NEEDS, [0, 3]];
      const second = walk(looped, (left) => [`Same quests, plus one more requirement: [0, 3]. Count again. Quest 0 now needs quest 3, so its count is ${left[0]} instead of 0.`, 0]);
      const stuck = span(0, QUESTS - 1).filter((q) => second.left[q] > 0);
      film.add(
        `The queue is empty, but only ${second.finished} of ${QUESTS} quests ${second.finished === 1 ? "is" : "are"} finished. Quests ${listOf(stuck)} never reached a count of 0, because each sits in a loop or waits on one. Return False.`,
        ...second.show([], tone(stuck, "hot"), "hot"),
      );
      return film.frames;
    },
  },

  {
    id: "network-delay",
    tier: 4,
    table: "graphs",
    prep: ["graphs", "heaps", "dicts"],
    title: "Watering the Fields",
    blurb: "Water spreads down one-way channels. When does the last field get wet?",
    fn: "delay_time",
    starter: `def delay_time(n, links, start):
    # Return the minute the last field gets water, or -1 if some field never does.
    pass
`,
    statement: `A farm has \`n\` fields, numbered \`1\` to \`n\`, joined by one-way channels. Each entry \`[a, b, minutes]\` in \`links\` is a channel that carries water from field \`a\` to field \`b\`, and water takes \`minutes\` to flow along it.

At minute 0 the gate at field \`start\` opens, and that field is wet. From then on, as soon as a field is wet, water flows out of it down **every** channel that leaves it. A field becomes wet the first time water arrives there, by any route.

Return the minute at which the **last** field becomes wet. If some field never gets water, return \`-1\`.

- Channels work in one direction only. \`[2, 5, 3]\` carries water from field 2 to field 5, never from 5 to 2.
- Two fields can be joined by more than one channel, with different times.
- A route through several channels can be faster than one direct channel.
- If \`n\` is 1, the only field is wet at minute 0, so return \`0\`.

A farm can have 20,000 fields and 100,000 channels.`,
    examples: [
      {
        call: "delay_time(5, [[1, 2, 7], [1, 3, 2], [3, 2, 3], [2, 4, 1], [3, 5, 9], [4, 5, 2]], 1)",
        result: "8",
        why: "Field 3 is wet at minute 2, field 2 at 5 (through field 3, not down the 7-minute channel), field 4 at 6 and field 5 at 8.",
      },
      { call: "delay_time(3, [[1, 2, 4], [3, 2, 1]], 1)", result: "-1", why: "No channel carries water into field 3." },
      { call: "delay_time(1, [], 1)", result: "0" },
    ],
    constraints: ["1 <= n <= 20,000", "0 <= len(links) <= 100,000", "1 <= a, b, start <= n, and a != b", "1 <= minutes <= 1,000"],
    tests: [
      {
        args: [
          5,
          [
            [1, 2, 7],
            [1, 3, 2],
            [3, 2, 3],
            [2, 4, 1],
            [3, 5, 9],
            [4, 5, 2],
          ],
          1,
        ],
        expected: 8,
        label: "a route through other fields beats a direct channel",
      },
      {
        args: [
          3,
          [
            [1, 2, 4],
            [3, 2, 1],
          ],
          1,
        ],
        expected: -1,
        label: "a field nothing flows into",
      },
      { args: [1, [], 1], expected: 0, label: "a farm of one field" },
      {
        args: [
          6,
          [
            [1, 6, 50],
            [1, 2, 3],
            [2, 3, 3],
            [3, 4, 3],
            [4, 5, 3],
            [5, 6, 3],
            [1, 5, 40],
          ],
          1,
        ],
        expected: 15,
        label: "five quick channels beat one slow one",
        hidden: true,
      },
      {
        args: [
          5,
          [
            [3, 1, 2],
            [3, 4, 6],
            [1, 2, 1],
            [2, 5, 2],
            [4, 5, 1],
            [5, 3, 9],
          ],
          3,
        ],
        expected: 6,
        label: "the gate is not at field 1",
        hidden: true,
      },
      {
        args: [
          3,
          [
            [1, 2, 9],
            [1, 2, 4],
            [2, 3, 5],
            [2, 3, 2],
          ],
          1,
        ],
        expected: 6,
        label: "two channels between the same fields",
        hidden: true,
      },
      {
        args: [
          4,
          [
            [1, 2, 1],
            [2, 3, 1],
            [3, 1, 1],
            [2, 4, 100],
          ],
          1,
        ],
        expected: 101,
        label: "the last field sits behind a slow channel",
        hidden: true,
      },
      {
        // A chain 1 -> 2 -> ... -> 20000 of 1-3 minute channels, listed backwards, plus slower jumps
        // forward, short channels backward, a few fast express channels, slow channels straight out of
        // field 1, and slow duplicates alongside the chain. The best routes run thousands of channels deep.
        argsPy:
          "(20000, [[i, i + 1, 1 + i * 37 % 3] for i in range(19999, 0, -1)] + [[i, i + 2 + i % 50, 3 * (2 + i % 50) + i % 7] for i in range(19948, 0, -1)] + [[i, i - 1 - i * 13 % min(300, i - 1), 1 + i % 9] for i in range(20000, 2, -1)] + [[i, i + 300 + i % 100, 1000] for i in range(19600, 0, -1)] + [[i, i + 500, 400] for i in range(1, 19500, 2000)] + [[1, i, 999] for i in range(2, 400, 3)] + [[i, i + 1 + i % 2, 10] for i in range(19998, 0, -1)], 1)",
        expected: 33997,
        label: "20,000 fields and about 100,000 channels",
        hidden: true,
      },
      {
        argsPy:
          "(20000, [[i, i + 1, 1 + i * 37 % 3] for i in range(19999, 0, -1)] + [[i, i + 2 + i % 50, 3 * (2 + i % 50) + i % 7] for i in range(19948, 0, -1)] + [[i, i - 1 - i * 13 % min(300, i - 1), 1 + i % 9] for i in range(20000, 2, -1)] + [[i, i + 300 + i % 100, 1000] for i in range(19600, 0, -1)] + [[i, i + 500, 400] for i in range(1, 19500, 2000)] + [[1, i, 999] for i in range(2, 400, 3)] + [[i, i + 1 + i % 2, 10] for i in range(19998, 0, -1)], 10000)",
        expected: 16999,
        label: "the same big farm with the gate in the middle",
        hidden: true,
      },
    ],
    parSeconds: 900,
    pattern: "shortestpath",
    hints: {
      nudge:
        "Water reaches fields in order of time. Of all the arrivals still on their way, the earliest one cannot be beaten by any other route, so how could you always pick out the earliest one quickly?",
      blueprint: [
        "Build a list of channels out of each field: for field a, the pairs (b, minutes).",
        "Keep a heap of arrivals as (minute, field) tuples, starting with (0, start), and a record of the minute each field got wet, empty at first. heapq orders tuples by their first item.",
        "Pop the earliest arrival. If that field already has a minute recorded, this is a later, slower arrival: skip it.",
        "Otherwise record the minute. No other route can reach the field sooner, because every arrival still in the heap is at least as late and channels only add time.",
        "Push an arrival for each channel out of the field, (minute + channel time, next field), unless the next field is already recorded.",
        "When the heap is empty, return the largest recorded minute if all n fields have one, and -1 if any field has none.",
      ],
    },
    debrief: {
      summary:
        "This is Dijkstra's algorithm. The heap always hands back the earliest arrival still pending, and since every channel takes at least a minute, no later arrival can lead back to a field sooner. So each field's time is final the first time it comes off the heap, and later copies are skipped. Counting channels instead of minutes fails whenever a slow direct channel competes with a quick route through several fields.",
      time: "O(links * log links)",
      space: "O(n + links)",
      interviewTip:
        "State the assumption out loud: Dijkstra needs times that are never negative. Explain the skip for stale heap entries, since Python's heapq cannot lower a priority in place. Then say that the answer is the largest settled time, and -1 if fewer than n fields were settled.",
    },
    demo: () => {
      const film = new Film();
      const times = wetTimes(FIELDS, CHANNELS, 1);
      const known = new Map<number, number>([[1, 0]]);
      const wetDict = (tones: Record<string, Tone>, n = FIELDS, wet = known) =>
        dict(
          span(1, n).map((f): [number, string | number] => [f, wet.has(f) ? wet.get(f)! : "?"]),
          { label: "field: wet at minute", tones },
        );
      film.add(
        `${Counted(FIELDS)} fields joined by one-way channels. Each channel shows the field it leads to and the minutes water takes to get there. The gate at field 1 opens at minute 0.`,
        channelDict(FIELDS, CHANNELS, { "1": "lit" }),
        wetDict({ "1": "lit" }),
      );
      const order = span(2, FIELDS)
        .filter((f) => times[f] !== null)
        .sort((x, y) => times[x]! - times[y]!);
      for (const f of order) {
        const ins = CHANNELS.filter(([a, b]) => b === f && known.has(a)).map(([a, , m]) => ({ a, m, total: known.get(a)! + m }));
        known.set(f, times[f]!);
        const sources = Object.fromEntries(ins.map(({ a }) => [String(a), "cool" as Tone]));
        const one = ins[0];
        film.add(
          ins.length === 1
            ? `Field ${f} has one channel in that carries water, from field ${one.a}. Water gets there at ${known.get(one.a)} + ${one.m} = minute ${one.total}.`
            : `Water reaches field ${f} along ${COUNT_WORDS[ins.length]} channels: ${listOf(ins.map(({ a, m, total }) => `from ${a} at ${known.get(a)} + ${m} = ${total}`))}. The first arrival counts: minute ${times[f]}.`,
          channelDict(FIELDS, CHANNELS, sources),
          wetDict({ [String(f)]: "lit" }),
        );
      }
      const last = order[order.length - 1];
      film.add(
        `Every field is wet. The last one, field ${last}, got water at minute ${times[last]}. Return ${times[last]}.`,
        wetDict({ ...Object.fromEntries(span(1, FIELDS).map((f) => [String(f), "good" as Tone])), [String(last)]: "lit" }),
        text("answer", times[last]!, "good"),
      );
      const small: Channel[] = [
        [1, 2, 4],
        [3, 2, 1],
      ];
      const smallTimes = wetTimes(3, small, 1);
      const dry = span(1, 3).filter((f) => smallTimes[f] === null);
      const smallWet = new Map(span(1, 3).flatMap((f): [number, number][] => (smallTimes[f] === null ? [] : [[f, smallTimes[f]!]])));
      film.add(
        `If some field never gets water, return -1. Here nothing flows into field ${listOf(dry)}. Its only channel leads out, and channels work one way.`,
        channelDict(3, small),
        wetDict(Object.fromEntries(dry.map((f) => [String(f), "hot" as Tone])), 3, smallWet),
        text("answer", -1, "hot"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const out = span(0, FIELDS).map((f) => CHANNELS.filter(([a]) => a === f));
      const heap: [number, number][] = [[0, 1]];
      const wet = new Map<number, number>();
      let last = 0;
      const show = (heapTones: Record<number, Tone>, wetTones: Record<string, Tone>, done = false) => {
        heap.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
        return [
          channelDict(FIELDS, CHANNELS),
          cells(
            heap.map(([m, f]) => `${m} @ ${f}`),
            { label: "heap of arrivals, earliest first (minute @ field)", tones: heapTones },
          ),
          dict(
            span(1, FIELDS).map((f): [number, string | number] => [f, wet.has(f) ? wet.get(f)! : "?"]),
            { label: "field: wet at minute (final)", tones: wetTones },
          ),
          text("last field wet at", wet.size ? last : "nothing yet", done ? "good" : undefined),
        ];
      };
      film.add(
        "Keep a heap of arrivals, each a minute and a field. A heap always hands back the smallest minute first. It starts with field 1 at minute 0.",
        ...show({ 0: "lit" }, {}),
      );
      let explained = false;
      while (heap.length) {
        heap.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
        const [m, f] = heap[0];
        if (wet.has(f)) {
          film.add(
            `Out comes field ${f} at minute ${m}. Field ${f} has been wet since minute ${wet.get(f)}, so this arrival is too late. Skip it.`,
            ...show({ 0: "hot" }, { [String(f)]: "cool" }),
          );
          heap.shift();
          continue;
        }
        heap.shift();
        wet.set(f, m);
        last = m;
        const pushes: string[] = [];
        for (const [, b, t] of out[f]) {
          if (wet.has(b)) continue;
          heap.push([m + t, b]);
          pushes.push(`field ${b} at ${m} + ${t} = ${m + t}`);
        }
        const pushText = pushes.length ? `Push ${listOf(pushes)}.` : "Its channels lead only to wet fields, so nothing is pushed.";
        let note: string;
        if (wet.size === 1) {
          note = `Out comes field ${f} at minute ${m}: it is wet. Push an arrival along each channel out of it: ${listOf(pushes)}.`;
        } else if (!explained) {
          note = `Out comes field ${f} at minute ${m}. Every arrival left in the heap is later, and channels only add time, so nothing can beat ${m}. ${pushText}`;
          explained = true;
        } else {
          note = `Out comes field ${f} at minute ${m}, the earliest left, so it is final. ${out[f].length ? pushText : "It has no channels out."}`;
        }
        film.add(note, ...show({}, { [String(f)]: "lit" }));
      }
      const allWet = wet.size === FIELDS;
      film.add(
        allWet
          ? `The heap is empty. All ${FIELDS} fields are wet, and the last one got water at minute ${last}. Return ${last}. Had any field stayed at ?, the answer would be -1.`
          : `The heap is empty, but some fields never got water. Return -1.`,
        ...show({}, Object.fromEntries([...wet.keys()].map((f) => [String(f), "good" as Tone])), true),
      );
      return film.frames;
    },
  },

  {
    id: "word-ladder",
    tier: 5,
    table: "graphs",
    prep: ["graphs", "queues", "sets", "big-o"],
    title: "Word Ladder",
    blurb: "Turn one word into another, a letter at a time, through real words.",
    fn: "ladder_length",
    starter: `def ladder_length(start, goal, words):
    # Return how many words are in the shortest chain from start to goal, or 0.
    pass
`,
    statement: `You want to turn the word \`start\` into the word \`goal\` by changing one letter at a time. Each change replaces exactly one letter with a different letter, in the same position. Letters are never added, removed or moved.

Every word you pass through after \`start\`, including \`goal\` itself, must appear in the list \`words\`. \`start\` does not have to be in the list.

Return the number of words in the **shortest** chain from \`start\` to \`goal\`, counting both \`start\` and \`goal\`. Return \`0\` if no chain exists.

- If \`goal\` is not in \`words\`, no chain exists: return \`0\`.
- \`start\` and \`goal\` are different words.
- Every word, including \`start\` and \`goal\`, has the same length and uses only the lowercase letters a to z.
- \`words\` may contain duplicates, and may contain \`start\`.

The list can hold 10,000 words.`,
    examples: [
      {
        call: 'ladder_length("lamp", "fire", ["lame", "fame", "fare", "fire", "lime", "dime", "dire", "lump"])',
        result: "5",
        why: "lamp, lame, fame, fare, fire. The chain through lime, dime and dire has 6 words.",
      },
      {
        call: 'ladder_length("lamp", "fire", ["lame", "fame", "fare", "lime", "dime", "dire"])',
        result: "0",
        why: "fire is not in the list.",
      },
      { call: 'ladder_length("cart", "card", ["card"])', result: "2", why: "One change, t to d. Both ends count." },
    ],
    constraints: [
      "1 <= len(start) <= 10",
      "1 <= len(words) <= 10,000",
      "Every word uses only lowercase a to z and has the same length as start.",
      "start != goal",
    ],
    tests: [
      { args: ["lamp", "fire", ["lame", "fame", "fare", "fire", "lime", "dime", "dire", "lump"]], expected: 5, label: "two chains of different lengths" },
      { args: ["lamp", "fire", ["lame", "fame", "fare", "lime", "dime", "dire"]], expected: 0, label: "the goal is not in the list" },
      { args: ["cart", "card", ["card"]], expected: 2, label: "one change away" },
      { args: ["ink", "pen", ["inn", "ion", "pin", "pen"]], expected: 0, label: "the goal is in the list but out of reach", hidden: true },
      { args: ["mild", "wilt", ["mild", "wild", "wilt", "milt"]], expected: 3, label: "the start is in the list too", hidden: true },
      {
        args: ["pit", "dog", ["pot", "pat", "bat", "bag", "bog", "dog", "dot"]],
        expected: 4,
        label: "a short chain hides beside a long one",
        hidden: true,
      },
      { args: ["ace", "ice", ["ice", "ice", "act"]], expected: 2, label: "duplicate words", hidden: true },
      { args: ["a", "c", ["b", "c"]], expected: 2, label: "one-letter words", hidden: true },
      {
        // 10,000 different eight-letter words over the letters a to d, in scrambled order. They are
        // all linked into one web, and the goal is the farthest word from the start, so a search
        // reaches every word before it finds the goal.
        argsPy:
          "('acacbbcb', 'bacdcabd', list(dict.fromkeys(''.join('abcd'[x >> 2 * k & 3] for k in range(8)) for x in ((i * i * 31 + i * 9973 + 7) % 65536 for i in range(40000))))[:10000])",
        expected: 14,
        label: "10,000 eight-letter words",
        hidden: true,
      },
      {
        argsPy:
          "('acacbbcb', 'zzzzzzzz', list(dict.fromkeys(''.join('abcd'[x >> 2 * k & 3] for k in range(8)) for x in ((i * i * 31 + i * 9973 + 7) % 65536 for i in range(40000))))[:9999] + ['zzzzzzzz'])",
        expected: 0,
        label: "10,000 words and the goal is cut off",
        hidden: true,
      },
    ],
    parSeconds: 1080,
    pattern: "graph",
    hints: {
      nudge:
        "Think of each word as a stop and each one-letter change as a road between two stops; you want the fewest roads from start to goal. To find a word's roads fast, build the words one letter away yourself instead of comparing it with the whole list.",
      blueprint: [
        "Put words in a set. If goal is not in it, return 0.",
        "Use a queue of (word, chain length) pairs, starting with (start, 1), and a set of words already reached, starting with start.",
        "Take a pair from the front. If the word is the goal, return its chain length.",
        "Otherwise, for each position in the word, try each of the 26 letters there. Every result that is in the word set and not reached yet is one change away: mark it reached and add it with chain length plus 1.",
        "The queue hands words back in order of chain length, so the first time the goal comes out, its length is the shortest. If the queue empties first, return 0.",
        "Building neighbors costs 26 tries per letter. Comparing each word with all 10,000 others on every step costs far more and runs out of time.",
      ],
    },
    debrief: {
      summary:
        "The words form a graph with an edge between any two words one letter apart, and breadth-first search finds the fewest edges from start to goal. The costly part is finding the edges. Comparing a word with every other word makes the search grow with the square of the list, while building the 26 times L candidate words and checking each in a set costs the same however long the list is.",
      time: "O(N * L * L * 26)",
      space: "O(N * L)",
      interviewTip:
        "Say the graph out loud before you code: words are nodes, one-letter changes are edges, and every step costs the same, so breadth-first search. Then name the bottleneck, finding neighbors, and the fix: generate candidates and look them up in a set, or group words by patterns like l_mp. Searching from both ends at once is a further speedup worth mentioning.",
    },
    demo: () => {
      const film = new Film();
      const ladders = laddersOf(LADDER_START, LADDER_GOAL, LADDER_WORDS);
      const best = ladders[0];
      const longer = ladders.find((chain) => chain.length > best.length)!;
      film.add(
        `Turn ${LADDER_START} into ${LADDER_GOAL} by changing one letter at a time. Every word after ${LADDER_START}, ${LADDER_GOAL} included, has to be in the list.`,
        cells(LADDER_WORDS, { label: "words" }),
        text("start", LADDER_START),
        text("goal", LADDER_GOAL),
      );
      const [from, to] = [best[0], best[1]];
      const changed = differences(from, to)[0];
      film.add(
        `${from} to ${to} changes one letter: the ${from[changed]} in position ${changed} becomes ${to[changed]}. ${to} is in the list, so the move is allowed.`,
        chars(from, { label: "from", tones: { [changed]: "lit" } }),
        chars(to, { label: "to", tones: { [changed]: "good" } }),
      );
      const [x, y] = ["lime", LADDER_GOAL];
      const both = differences(x, y);
      film.add(
        `${x} to ${y} is not one move. It changes ${COUNT_WORDS[both.length]} letters, ${listOf(both.map((i) => `the ${x[i]}`))}. One change at a time is the rule.`,
        chars(x, { label: "from", tones: tone(both, "hot") }),
        chars(y, { label: "to", tones: tone(both, "hot") }),
      );
      film.add(
        `${best.join(", ")}: a chain of ${best.length} words, counting both ends. Each word is one letter away from the next.`,
        cells(best, { label: "a chain", tones: tone(span(0, best.length - 1), "good") }),
        text("words in the chain", best.length, "good"),
      );
      film.add(
        `${longer.join(", ")} also works, but it has ${longer.length} words. Return the shortest count: ${best.length}.`,
        cells(longer, { label: "a longer chain", tones: tone(span(0, longer.length - 1), "cool") }),
        text("answer", best.length, "good"),
      );
      const missing = LADDER_WORDS.filter((w) => w !== LADDER_GOAL);
      film.add(
        `If ${LADDER_GOAL} were missing from the list, there would be no chain at all, however close the other words come. The answer would be 0.`,
        cells(missing, { label: "words" }),
        text("goal", LADDER_GOAL, "hot"),
        text("answer", 0, "hot"),
      );
      return film.frames;
    },
    xray: () => {
      const film = new Film();
      const allowed = new Set(LADDER_WORDS);
      const reached = new Map<string, number>([[LADDER_START, 1]]);
      const queue = [LADDER_START];
      const show = (current: string | null, letterTones: Record<number, Tone>, fresh: string[]) => [
        cells(queue, { label: "queue, front first" }),
        dict([...reached], {
          label: "word: chain length when first reached",
          tones: Object.fromEntries(fresh.map((w) => [w, "good" as Tone])),
        }),
        ...(current ? [chars(current, { label: "word being expanded", tones: letterTones })] : []),
      ];
      film.add(
        `Put the list in a set, so checking whether a word is allowed takes one step. Start a queue with ${LADDER_START} at chain length 1, and record ${LADDER_START} as reached.`,
        ...show(null, {}, [LADDER_START]),
      );
      let first = true;
      while (queue.length) {
        const word = queue.shift()!;
        const length = reached.get(word)!;
        if (word === LADDER_GOAL) {
          film.add(
            `${word} comes off the queue, and it is the goal. Words leave the queue in order of chain length, so no shorter chain exists. Return ${length}.`,
            ...show(word, tone(span(0, word.length - 1), "good"), []),
          );
          break;
        }
        const byPosition = nextWords(word, allowed);
        if (first) {
          byPosition.forEach((found, i) => {
            const fresh = found.filter((w) => !reached.has(w));
            fresh.forEach((w) => {
              reached.set(w, length + 1);
              queue.push(w);
            });
            const pattern = word.slice(0, i) + "_" + word.slice(i + 1);
            film.add(
              `${i === 0 ? `${word} comes off the queue. Try` : "Now try"} every letter from a to z in position ${i}, ${pattern}. ${found.length ? `${listOf(found)} ${found.length === 1 ? "is" : "are"} in the set, so ${fresh.length === 1 ? "it joins" : "they join"} the queue at length ${length + 1}.` : "None of the 25 new words is in the set."}`,
              ...show(word, { [i]: "lit" }, fresh),
            );
          });
          first = false;
          continue;
        }
        const found = byPosition.flat();
        const fresh = found.filter((w) => !reached.has(w));
        fresh.forEach((w) => {
          reached.set(w, length + 1);
          queue.push(w);
        });
        const old = found.filter((w) => !fresh.includes(w));
        film.add(
          !found.length
            ? `${word} comes off the queue. No word in the set is one letter away from it, so nothing is added.`
            : `${word} comes off the queue. One letter away in the set: ${listOf(found)}. ${fresh.length ? `New: ${listOf(fresh)}, at length ${length + 1}.` : ""}${old.length ? ` ${listOf(old)} ${old.length === 1 ? "was" : "were"} reached earlier, so ${old.length === 1 ? "it is" : "they are"} skipped.` : ""}`,
          ...show(word, {}, fresh),
        );
      }
      return film.frames;
    },
  },
];
