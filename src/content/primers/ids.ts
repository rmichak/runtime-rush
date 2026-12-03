import type { PatternId } from "../types";
import type { Primer, PrimerGroup, PrimerId } from "./types";

/** Every page of the manual, by group, in reading order. */
export const PRIMER_ORDER: Record<PrimerGroup, PrimerId[]> = {
  python: ["variables", "functions", "conditionals", "loops", "arithmetic", "strings", "lists", "errors", "classes", "binary-numbers"],
  structures: ["dicts", "sets", "stacks", "queues", "heaps", "grids", "linked-lists", "trees", "binary-search-trees", "tries", "graphs"],
  techniques: [
    "big-o",
    "recursion",
    "hashing",
    "two-pointers",
    "sliding-window",
    "binary-search",
    "sorting",
    "greedy",
    "prefix-sums",
    "dynamic-programming",
    "graph-search",
    "backtracking",
    "pointer-rewiring",
    "tree-traversal",
    "matrix-traversal",
    "bit-manipulation",
    "union-find",
    "topological-sort",
    "shortest-paths",
    "structure-design",
  ],
};

/** Which page teaches which pattern. Pages not listed here teach none. */
export const PRIMER_PATTERN: Partial<Record<PrimerId, PatternId>> = {
  loops: "loops",
  strings: "strings",
  arithmetic: "math",
  stacks: "stack",
  heaps: "heap",
  tries: "trie",
  hashing: "hashmap",
  "two-pointers": "twopointers",
  "sliding-window": "window",
  "binary-search": "binarysearch",
  sorting: "sorting",
  greedy: "greedy",
  "prefix-sums": "prefix",
  "dynamic-programming": "dp",
  "graph-search": "graph",
  backtracking: "backtracking",
  "pointer-rewiring": "linkedlist",
  "tree-traversal": "tree",
  "matrix-traversal": "matrix",
  "bit-manipulation": "bits",
  "union-find": "unionfind",
  "topological-sort": "toposort",
  "shortest-paths": "shortestpath",
  "structure-design": "design",
};

export const groupOfPrimer = (id: PrimerId): PrimerGroup =>
  (Object.keys(PRIMER_ORDER) as PrimerGroup[]).find((group) => PRIMER_ORDER[group].includes(id))!;

/**
 * Why a page cannot be on a level's reading list, or null when it can. A
 * reading list is background: it must not hand over what the Pattern Lamp sells.
 */
export function prepProblem(id: string, level: { tier: number; pattern: PatternId }): string | null {
  const known = Object.values(PRIMER_ORDER).flat() as string[];
  if (!known.includes(id)) return `unknown manual page "${id}"`;
  const pattern = PRIMER_PATTERN[id as PrimerId];
  if (pattern && groupOfPrimer(id as PrimerId) === "techniques") return `"${id}" is a technique page and cannot be pre-reading`;
  if (pattern && level.tier > 1 && pattern === level.pattern) return `"${id}" teaches this level's own pattern`;
  return null;
}

/** A group's pages in reading order, from the files they are written in. Pages not written yet are left out. */
export function inOrder(group: PrimerGroup, ...sources: Primer[][]): Primer[] {
  const pages = sources.flat();
  return PRIMER_ORDER[group].map((id) => pages.find((page) => page.id === id)).filter((page): page is Primer => page !== undefined);
}
