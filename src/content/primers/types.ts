import type { Frame } from "@/lib/viz";
import type { PatternId } from "../types";

/** Every page in the manual. */
export type PrimerId =
  // Python basics
  | "variables"
  | "functions"
  | "conditionals"
  | "loops"
  | "arithmetic"
  | "strings"
  | "lists"
  | "errors"
  | "classes"
  | "binary-numbers"
  // Data structures
  | "dicts"
  | "sets"
  | "stacks"
  | "queues"
  | "heaps"
  | "grids"
  | "linked-lists"
  | "trees"
  | "binary-search-trees"
  | "tries"
  | "graphs"
  // Techniques
  | "big-o"
  | "recursion"
  | "hashing"
  | "two-pointers"
  | "sliding-window"
  | "binary-search"
  | "sorting"
  | "greedy"
  | "prefix-sums"
  | "dynamic-programming"
  | "graph-search"
  | "backtracking"
  | "pointer-rewiring"
  | "tree-traversal"
  | "matrix-traversal"
  | "bit-manipulation"
  | "union-find"
  | "topological-sort"
  | "shortest-paths"
  | "structure-design";

export type PrimerGroup = "python" | "structures" | "techniques";

export interface Snippet {
  /** What the snippet shows, in a few words. */
  caption: string;
  /** Python that runs on its own. Comments show what gets printed. */
  code: string;
}

export interface PrimerLink {
  label: string;
  href: string;
}

/**
 * One page of the manual: background a player can read before a level.
 * It teaches the idea on its own examples and never solves a level.
 */
export interface Primer {
  id: PrimerId;
  title: string;
  group: PrimerGroup;
  /** One sentence saying what it is. Shown wherever primers are listed. */
  gist: string;
  /** The explanation, in the same light markdown as level statements. */
  body: string;
  snippets: Snippet[];
  /** Mistakes people make with it. */
  pitfalls: string[];
  /** Where to read more. Official documentation first. */
  links: PrimerLink[];
  /** A short animation of the idea on made-up data. */
  film?: () => Frame[];
  /**
   * Set on the page that teaches one of the patterns. A level keeps
   * the page for its own pattern shut until the Pattern Lamp is lit or the
   * level is cleared, so the manual never gives a paid hint away.
   */
  pattern?: PatternId;
}
