/**
 * Frames for the visual explainers.
 *
 * A level's `demo()` and `xray()` each return a list of frames. A frame is one
 * caption plus a few drawable parts (a row of cells, a bar chart, a grid...).
 * The player steps through them like a flip book.
 */

/** How a cell, bar or key is coloured. */
export type Tone =
  | "lit" // yellow: the thing being looked at right now
  | "hot" // red: rejected, wrong, a problem
  | "good" // green: accepted, part of the answer
  | "cool" // blue: remembered for later, a second thing being compared
  | "dim"; // faded: finished with, out of play

/** A row of boxes: a list, or a string split into characters. */
export interface CellsPart {
  kind: "cells";
  label?: string;
  values: (string | number)[];
  /** index -> tone */
  tones?: Record<number, Tone>;
  /** pointer name -> index it points at (may equal values.length for "past the end") */
  pointers?: Record<string, number>;
  /** show 0-based index numbers under the cells */
  index?: boolean;
}

/** A bar chart: heights, prices, anything where size matters. */
export interface BarsPart {
  kind: "bars";
  label?: string;
  values: number[];
  tones?: Record<number, Tone>;
  pointers?: Record<string, number>;
  /** units of water sitting on top of each bar */
  water?: number[];
}

/** A 2D grid: a map, a board, a DP table. */
export interface GridPart {
  kind: "grid";
  label?: string;
  rows: (string | number)[][];
  /** "row,col" -> tone */
  tones?: Record<string, Tone>;
  rowLabels?: (string | number)[];
  colLabels?: (string | number)[];
}

/** A dictionary / set: key -> value pairs. */
export interface MapPart {
  kind: "map";
  label?: string;
  entries: [string | number, string | number][];
  /** key (as a string) -> tone */
  tones?: Record<string, Tone>;
}

/** Ranges drawn on a number line. */
export interface IntervalsPart {
  kind: "intervals";
  label?: string;
  items: [number, number][];
  tones?: Record<number, Tone>;
}

/** One labelled value: a running total, the answer so far. */
export interface TextPart {
  kind: "text";
  label: string;
  value: string | number;
  tone?: Tone;
}

export type Part = CellsPart | BarsPart | GridPart | MapPart | IntervalsPart | TextPart;

export interface Frame {
  /** One or two short sentences. Plain words, no code. */
  note: string;
  parts: Part[];
}

type Opts<T> = Omit<T, "kind" | "values" | "rows" | "entries" | "items" | "value" | "label">;

export const cells = (
  values: (string | number)[],
  opts: Opts<CellsPart> & { label?: string } = {},
): CellsPart => ({ kind: "cells", values: [...values], ...opts });

/** A string as a row of single-character cells. */
export const chars = (s: string, opts: Opts<CellsPart> & { label?: string } = {}): CellsPart =>
  cells([...s], opts);

export const bars = (
  values: number[],
  opts: Opts<BarsPart> & { label?: string } = {},
): BarsPart => ({ kind: "bars", values: [...values], ...opts });

export const grid = (
  rows: (string | number)[][],
  opts: Opts<GridPart> & { label?: string } = {},
): GridPart => ({ kind: "grid", rows: rows.map((r) => [...r]), ...opts });

export const dict = (
  entries: [string | number, string | number][],
  opts: Opts<MapPart> & { label?: string } = {},
): MapPart => ({ kind: "map", entries: entries.map((e) => [...e] as [string | number, string | number]), ...opts });

export const intervals = (
  items: [number, number][],
  opts: Opts<IntervalsPart> & { label?: string } = {},
): IntervalsPart => ({ kind: "intervals", items: items.map((i) => [...i] as [number, number]), ...opts });

export const text = (label: string, value: string | number, tone?: Tone): TextPart => ({
  kind: "text",
  label,
  value,
  tone,
});

/** Collects frames. `film.add("caption", cells([...]), text("total", 3))`. */
export class Film {
  readonly frames: Frame[] = [];

  add(note: string, ...parts: Part[]): this {
    this.frames.push({ note, parts });
    return this;
  }
}

/** Tone every index in `indices` the same way. */
export function tone(indices: number[], t: Tone): Record<number, Tone> {
  const out: Record<number, Tone> = {};
  for (const i of indices) out[i] = t;
  return out;
}

/** Indices lo..hi inclusive. */
export function span(lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let i = lo; i <= hi; i++) out.push(i);
  return out;
}
