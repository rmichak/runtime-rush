import type { Frame } from "@/lib/viz";
import type { PrimerId } from "./primers/types";

/** Difficulty. 0 is for people who have never programmed; 5 is expert. It sets what a level is worth. */
export type TierId = 0 | 1 | 2 | 3 | 4 | 5;

/**
 * Which table a level sits on. The main table is the climb from FizzBuzz to
 * N-Queens. First Ball is the warm-up for brand-new programmers. The rest are
 * side tables, one per topic, each cleared in its own order.
 */
export type TableId =
  | "first-ball"
  | "main"
  | "linked-lists"
  | "trees"
  | "search"
  | "numbers"
  | "dp"
  | "graphs"
  | "backtracking"
  | "design";

/** How a JSON test value becomes the Python object the player's code receives, and back. */
export type ValueKind =
  | "plain" // passed as written
  | "linked" // a list becomes a chain of ListNode; a returned chain becomes a list
  | "linked-cycle" // [values, pos]: a chain whose last node points back at index pos (-1 for no loop)
  | "tree"; // a level-order list, None for a missing child, becomes a TreeNode

export interface LevelIO {
  /** One entry per argument, in order. Missing entries are "plain". */
  args?: ValueKind[];
  /** How the return value is turned back into JSON before it is compared and shown. */
  result?: ValueKind;
  /**
   * "ops" means the thing under test is a class named by \`fn\`. Each test's args are
   * [method names, argument lists]. The first entry is the constructor. The
   * expected value is the list of what each call returned (None for the constructor).
   */
  call?: "function" | "ops";
}

/** How the player's return value is compared with the expected value. */
export type Comparator =
  | "exact" // equal, with tuples treated as lists
  | "unordered" // a list where the order of items does not matter
  | "unordered_nested" // a list of lists where neither order matters
  | "float"; // numbers within 1e-6

export interface TestCase {
  /** Arguments as JSON, passed positionally. */
  args?: unknown[];
  /** Or: a Python expression that evaluates to a tuple of arguments. For big generated inputs. */
  argsPy?: string;
  /** Expected return value as JSON. */
  expected?: unknown;
  /** Or: a Python expression that evaluates to the expected value. */
  expectedPy?: string;
  /** What this test is checking, in a few words. Shown on the drop target. */
  label: string;
  /** Hidden tests show pass or fail only. */
  hidden?: boolean;
}

/** The technique family a problem belongs to. One lamp on the pattern board each. */
export type PatternId =
  | "loops"
  | "strings"
  | "math"
  | "hashmap"
  | "twopointers"
  | "window"
  | "stack"
  | "binarysearch"
  | "sorting"
  | "greedy"
  | "prefix"
  | "heap"
  | "dp"
  | "graph"
  | "backtracking"
  // First Ball and the side tables
  | "basics"
  | "linkedlist"
  | "tree"
  | "trie"
  | "unionfind"
  | "toposort"
  | "shortestpath"
  | "bits"
  | "matrix"
  | "design";

export interface Example {
  /** The call as the player would type it: `two_sum([2, 7, 11, 15], 9)` */
  call: string;
  /** The return value as Python would print it: `[0, 1]` */
  result: string;
  /** Optional one-line reason. */
  why?: string;
}

export interface Level {
  /** URL slug, unique. */
  id: string;
  tier: TierId;
  /** Which table the level is on. Left out, it is the main table. */
  table?: TableId;
  /**
   * The manual pages to read first: the background the level assumes, never its
   * trick. Two to four. Main-table levels keep theirs in src/content/prep.ts.
   */
  prep?: PrimerId[];
  /** Set when arguments or the result are linked lists or trees, or the level tests a class. */
  io?: LevelIO;
  title: string;
  /** One line shown on the playfield map. */
  blurb: string;
  /** The function the player must define. For a class level, the class name. */
  fn: string;
  /** Code the editor opens with. Must define `fn` and must NOT pass the tests. */
  starter: string;
  /**
   * The problem, in light markdown: blank-line paragraphs, `code`, **bold**,
   * and "- " bullets. Written fresh, never copied from another site.
   */
  statement: string;
  examples: Example[];
  /** Input limits, each a short line. */
  constraints: string[];
  /** At least 5. The first 2-4 are visible; mark the rest `hidden`. */
  tests: TestCase[];
  comparator?: Comparator;
  /** Seconds a prepared player needs. Drives how fast the hurry-up drains. */
  parSeconds: number;
  pattern: PatternId;
  hints: {
    /** One sentence that points at the idea without naming the full approach. */
    nudge: string;
    /** The approach as 3-6 plain-English steps. No code. */
    blueprint: string[];
  };
  /** Shown after the level is cleared. */
  debrief: {
    /** Two or three sentences on why the approach works. */
    summary: string;
    /** Big-O time, e.g. "O(n)". */
    time: string;
    /** Big-O extra space, e.g. "O(1)". */
    space: string;
    /** What to say or watch for when this comes up in an interview. */
    interviewTip: string;
  };
  /** Free explainer: shows what the problem is asking, on a small example. */
  demo: () => Frame[];
  /** Paid hint: walks through the technique, step by step, without code. */
  xray: () => Frame[];
}
