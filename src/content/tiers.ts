import type { PatternId, TierId } from "./types";

export interface Tier {
  id: TierId;
  /** Playfield zone name. */
  name: string;
  /** Plain difficulty word. */
  difficulty: string;
  /** Hurry-up starting value for every level in the tier. */
  base: number;
  /** One line under the zone name on the map. */
  pitch: string;
}

export const TIERS: Tier[] = [
  {
    id: 0,
    name: "First Ball",
    difficulty: "Brand new",
    base: 10_000,
    pitch: "Never written code? One small idea per level, and nothing is timed.",
  },
  {
    id: 1,
    name: "Plunger Lane",
    difficulty: "Very beginning",
    base: 100_000,
    pitch: "Loops, strings and your first functions. Launch the ball.",
  },
  {
    id: 2,
    name: "Bumpers",
    difficulty: "Easy",
    base: 250_000,
    pitch: "The classics every phone screen opens with.",
  },
  {
    id: 3,
    name: "Ramps",
    difficulty: "Medium",
    base: 500_000,
    pitch: "One clean idea separates the slow answer from the fast one.",
  },
  {
    id: 4,
    name: "Multiball",
    difficulty: "Hard",
    base: 1_000_000,
    pitch: "Several moving parts at once. Keep them all in play.",
  },
  {
    id: 5,
    name: "Wizard Mode",
    difficulty: "Expert",
    base: 2_500_000,
    pitch: "The problems people brag about solving.",
  },
];

export const tierOf = (id: TierId): Tier => TIERS.find((tier) => tier.id === id)!;

/** The five zones of the main table. First Ball is its own table. */
export const ZONES: Tier[] = TIERS.filter((tier) => tier.id !== 0);

export interface Pattern {
  id: PatternId;
  /** Short name for the lamp. */
  name: string;
  /** What the technique is, in one sentence. */
  gist: string;
}

/** The pattern board. Order is the order the lamps sit on the board. */
export const PATTERNS: Pattern[] = [
  { id: "loops", name: "Loops & Logic", gist: "Walk the input once and decide something at each step." },
  { id: "strings", name: "Strings", gist: "Treat text as a sequence: index it, slice it, rebuild it." },
  { id: "math", name: "Math", gist: "A number property does the work a loop would otherwise do." },
  { id: "hashmap", name: "Hash Map", gist: "Remember what you have seen so each lookup is instant." },
  { id: "twopointers", name: "Two Pointers", gist: "Two positions move toward each other or in step." },
  { id: "window", name: "Sliding Window", gist: "Grow and shrink a range instead of restarting it." },
  { id: "stack", name: "Stack", gist: "The most recent unfinished thing gets handled first." },
  { id: "binarysearch", name: "Binary Search", gist: "Halve the search space with every question." },
  { id: "sorting", name: "Sorting", gist: "Put things in order first and the answer falls out." },
  { id: "greedy", name: "Greedy", gist: "Take the best move available now and never look back." },
  { id: "prefix", name: "Prefix Sums", gist: "Precompute running totals so any range is one subtraction." },
  { id: "heap", name: "Heap / Deque", gist: "Keep only the best few candidates within reach." },
  { id: "dp", name: "Dynamic Programming", gist: "Solve small cases once and build the big answer from them." },
  { id: "graph", name: "Graph Search", gist: "Explore neighbours outward and never visit a place twice." },
  { id: "backtracking", name: "Backtracking", gist: "Try a choice, go deeper, and undo it when it fails." },
  { id: "basics", name: "First Steps", gist: "Take what you are given, do one thing to it, and hand the result back." },
  { id: "linkedlist", name: "Pointer Rewiring", gist: "Walk the chain one node at a time and change where the links point." },
  { id: "tree", name: "Tree Recursion", gist: "Answer for one node by asking each child the same question." },
  { id: "trie", name: "Trie", gist: "Store words letter by letter so shared beginnings are stored once." },
  { id: "unionfind", name: "Union-Find", gist: "Track which group each item is in and merge two groups cheaply." },
  { id: "toposort", name: "Topological Sort", gist: "Do each thing only after everything it depends on is done." },
  { id: "shortestpath", name: "Shortest Path", gist: "Always extend the cheapest route found so far." },
  { id: "bits", name: "Bit Tricks", gist: "Treat a number as a row of switches and flip them directly." },
  { id: "matrix", name: "Matrix Walk", gist: "Cross a grid by rows, columns, layers or diagonals without losing your place." },
  { id: "design", name: "Design", gist: "Combine two simple structures so every operation stays fast." },
];

export const patternOf = (id: PatternId): Pattern => PATTERNS.find((p) => p.id === id)!;
