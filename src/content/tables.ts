import type { TableId } from "./types";

export interface Table {
  id: TableId;
  name: string;
  /** warmup: always open, not timed. main: the climb. side: one topic, open once Plunger Lane is cleared. */
  kind: "warmup" | "main" | "side";
  /** One line under the name. */
  pitch: string;
}

/** Every table, in the order they are shown. */
export const TABLES: Table[] = [
  {
    id: "first-ball",
    name: "First Ball",
    kind: "warmup",
    pitch: "Never written code before? Start here. One small idea per level, and nothing is timed.",
  },
  { id: "main", name: "The Main Table", kind: "main", pitch: "The interview classics in five zones, FizzBuzz to N-Queens." },
  { id: "linked-lists", name: "Linked Lists", kind: "side", pitch: "Nodes and pointers: reverse them, merge them, find the loop." },
  { id: "trees", name: "Trees", kind: "side", pitch: "Depth, order and ancestors, one node at a time." },
  { id: "search", name: "Binary Search", kind: "side", pitch: "Halving, on sorted lists and on answers." },
  { id: "numbers", name: "Numbers and Grids", kind: "side", pitch: "Bits, primes and walking a matrix." },
  { id: "dp", name: "Dynamic Programming", kind: "side", pitch: "Small answers that build big ones." },
  { id: "graphs", name: "Graphs", kind: "side", pitch: "Paths, dependencies and groups." },
  { id: "backtracking", name: "Backtracking", kind: "side", pitch: "Every arrangement, without trying every arrangement." },
  { id: "design", name: "Design", kind: "side", pitch: "Build the data structure itself: stacks, caches and tries." },
];

export const getTable = (id: TableId): Table => TABLES.find((table) => table.id === id)!;

export const SIDE_TABLES: Table[] = TABLES.filter((table) => table.kind === "side");
