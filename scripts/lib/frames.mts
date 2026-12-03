/** Checks that explainer frames can be drawn. Shared by the level and primer validators. */
import { layoutTree, type Frame, type Part } from "../../src/lib/viz";

export function checkPart(part: Part, where: string, problems: string[]) {
  const inRange = (i: number, n: number, allowEnd = false) => Number.isInteger(i) && i >= 0 && (allowEnd ? i <= n : i < n);
  if (part.kind === "cells" || part.kind === "bars") {
    const n = part.values.length;
    if (n === 0 && part.kind === "bars") problems.push(`${where}: empty bars`);
    if (n > 24) problems.push(`${where}: ${n} ${part.kind} is too many to draw (max 24)`);
    for (const key of Object.keys(part.tones ?? {})) {
      if (!inRange(Number(key), n)) problems.push(`${where}: tone index ${key} out of range 0..${n - 1}`);
    }
    for (const [name, at] of Object.entries(part.pointers ?? {})) {
      if (!inRange(at, n, true) && at !== -1) problems.push(`${where}: pointer "${name}" at ${at} out of range`);
    }
    if (part.kind === "bars" && part.water && part.water.length !== n) problems.push(`${where}: water length differs from values`);
  } else if (part.kind === "grid") {
    const rows = part.rows.length;
    const cols = part.rows[0]?.length ?? 0;
    if (rows === 0 || cols === 0) problems.push(`${where}: empty grid`);
    if (rows > 12 || cols > 14) problems.push(`${where}: grid ${rows}x${cols} is too big to draw (max 12x14)`);
    if (part.rows.some((r) => r.length !== cols)) problems.push(`${where}: ragged grid`);
    for (const key of Object.keys(part.tones ?? {})) {
      const [r, c] = key.split(",").map(Number);
      if (!inRange(r, rows) || !inRange(c, cols)) problems.push(`${where}: grid tone "${key}" out of range`);
    }
  } else if (part.kind === "map") {
    if (part.entries.length > 14) problems.push(`${where}: map with ${part.entries.length} entries is too big (max 14)`);
  } else if (part.kind === "intervals") {
    if (part.items.length === 0 || part.items.length > 10) problems.push(`${where}: intervals needs 1-10 items`);
    for (const [s, e] of part.items) if (!(s <= e)) problems.push(`${where}: interval [${s}, ${e}] is backwards`);
    for (const key of Object.keys(part.tones ?? {})) {
      if (!inRange(Number(key), part.items.length)) problems.push(`${where}: interval tone ${key} out of range`);
    }
  } else if (part.kind === "chain") {
    const n = part.values.length;
    if (n > 10) problems.push(`${where}: a chain of ${n} nodes is too long to draw (max 10)`);
    for (const key of Object.keys(part.tones ?? {})) {
      if (!inRange(Number(key), n)) problems.push(`${where}: tone index ${key} out of range 0..${n - 1}`);
    }
    for (const [name, at] of Object.entries(part.pointers ?? {})) {
      if (!inRange(at, n, true)) problems.push(`${where}: pointer "${name}" at ${at} out of range`);
    }
    if (part.loopTo !== undefined && !inRange(part.loopTo, n)) problems.push(`${where}: loopTo ${part.loopTo} out of range`);
  } else if (part.kind === "tree") {
    const spots = layoutTree(part.values);
    if (spots.length === 0) problems.push(`${where}: empty tree`);
    if (spots.length > 15) problems.push(`${where}: a tree of ${spots.length} nodes is too big to draw (max 15)`);
    if (spots.some((spot) => spot.depth > 4)) problems.push(`${where}: tree is more than 5 levels deep`);
    const drawn = new Set(spots.map((spot) => spot.index));
    if (part.values.some((value, i) => value !== null && !drawn.has(i))) problems.push(`${where}: the level-order list has values under a missing node`);
    for (const key of Object.keys(part.tones ?? {})) {
      if (!drawn.has(Number(key))) problems.push(`${where}: tone index ${key} is not a node`);
    }
    for (const [name, at] of Object.entries(part.pointers ?? {})) {
      if (!drawn.has(at)) problems.push(`${where}: pointer "${name}" at ${at} is not a node`);
    }
  } else if (part.kind === "text") {
    if (!part.label) problems.push(`${where}: text part needs a label`);
    if (String(part.value).length > 60) problems.push(`${where}: text value is too long (max 60 chars)`);
  }
}

export function checkFilm(name: string, make: () => Frame[], problems: string[], maxFrames = 40) {
  let frames: Frame[];
  try {
    frames = make();
  } catch (error) {
    problems.push(`${name}() threw: ${(error as Error).message}`);
    return;
  }
  if (frames.length < 3) problems.push(`${name}() has ${frames.length} frames (need at least 3)`);
  if (frames.length > maxFrames) problems.push(`${name}() has ${frames.length} frames (max ${maxFrames})`);
  frames.forEach((frame, i) => {
    const where = `${name}() frame ${i + 1}`;
    if (!frame.note.trim()) problems.push(`${where}: empty note`);
    if (frame.note.length > 220) problems.push(`${where}: note is ${frame.note.length} chars (max 220)`);
    if (frame.parts.length === 0) problems.push(`${where}: no parts`);
    if (frame.parts.length > 4) problems.push(`${where}: ${frame.parts.length} parts (max 4)`);
    frame.parts.forEach((part, j) => checkPart(part, `${where} part ${j + 1}`, problems));
  });
}
