"use client";

import { ArrowRight, ArrowUp, ChevronLeft, ChevronRight, CornerDownLeft, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { useReducedMotion } from "@/lib/client/motion";
import { layoutTree, type Frame, type Part, type Tone } from "@/lib/viz";

/** How each tone is painted on a cream card. */
const TONE: Record<Tone, string> = {
  lit: "bg-sun-400 text-ink border-ink",
  good: "bg-jade text-ink border-ink",
  hot: "bg-flame-600 text-cream-50 border-ink",
  cool: "bg-cabinet-300 text-ink border-ink",
  dim: "bg-cream-100 text-ink-soft border-ink/25",
};
const PLAIN = "bg-white text-ink border-ink";
const BAR: Record<Tone, string> = {
  lit: "bg-sun-400",
  good: "bg-jade",
  hot: "bg-flame-600",
  cool: "bg-cabinet-300",
  dim: "bg-cream-300",
};

const paint = (tone: Tone | undefined) => (tone ? TONE[tone] : PLAIN);

function PartLabel({ children }: { children?: string }) {
  return children ? <p className="label mb-1.5 text-[0.75rem] text-ink-soft">{children}</p> : null;
}

/** The names of the pointers sitting under one position. */
function Pointers({ names }: { names: string[] }) {
  return (
    <div className="flex min-h-9 flex-col items-center pt-0.5 text-flame-700">
      {names.length > 0 && <ArrowUp size={13} strokeWidth={3} aria-hidden />}
      {names.map((name) => (
        <span key={name} className="label text-[0.75rem] leading-none tracking-wide">
          {name}
        </span>
      ))}
    </div>
  );
}

const namesAt = (pointers: Record<string, number> | undefined, index: number) =>
  Object.entries(pointers ?? {})
    .filter(([, at]) => at === index)
    .map(([name]) => name);

function Cells({ part }: { part: Extract<Part, { kind: "cells" }> }) {
  const hasPointers = part.pointers !== undefined;
  const pastEnd = namesAt(part.pointers, part.values.length);
  return (
    <div>
      <PartLabel>{part.label}</PartLabel>
      <div className="flex flex-wrap gap-x-1 gap-y-2">
        {part.values.length === 0 && pastEnd.length === 0 && (
          <span className="grid h-10 place-items-center rounded-md border-2 border-dashed border-ink/30 px-3 text-sm text-ink-soft">empty</span>
        )}
        {part.values.map((value, i) => (
          <div key={i} className="flex flex-col items-center">
            <span
              className={`grid h-10 min-w-10 place-items-center rounded-md border-2 px-2 font-mono text-[0.9375rem] font-semibold transition-colors duration-200 ${paint(part.tones?.[i])}`}
            >
              {value === " " ? <span className="sr-only">space</span> : value}
            </span>
            {part.index && <span className="tabular mt-0.5 text-[0.75rem] leading-none text-ink-soft">{i}</span>}
            {hasPointers && <Pointers names={namesAt(part.pointers, i)} />}
          </div>
        ))}
        {pastEnd.length > 0 && (
          <div className="flex flex-col items-center">
            <span className="h-10 min-w-10 rounded-md border-2 border-dashed border-ink/30" />
            {part.index && <span className="mt-0.5 text-[0.75rem] leading-none text-ink-soft">end</span>}
            <Pointers names={pastEnd} />
          </div>
        )}
      </div>
    </div>
  );
}

function Bars({ part }: { part: Extract<Part, { kind: "bars" }> }) {
  const water = part.water ?? [];
  const top = Math.max(1, ...part.values.map((v, i) => Math.max(0, v) + (water[i] ?? 0)));
  const hasPointers = part.pointers !== undefined;
  return (
    <div>
      <PartLabel>{part.label}</PartLabel>
      <div className="flex gap-1">
        {part.values.map((value, i) => (
          <div key={i} className="flex min-w-6 max-w-11 flex-1 flex-col items-center">
            <div className="flex h-28 w-full flex-col justify-end">
              {(water[i] ?? 0) > 0 && (
                <div
                  className="w-full rounded-t-sm border-2 border-b-0 border-cabinet-600 bg-cabinet-300/70"
                  style={{ height: `${((water[i] ?? 0) / top) * 100}%` }}
                />
              )}
              <div
                className={`w-full border-2 border-ink transition-colors duration-200 ${(water[i] ?? 0) > 0 ? "" : "rounded-t-sm"} ${part.tones?.[i] ? BAR[part.tones[i]] : "bg-cabinet-600"}`}
                style={{ height: `${(Math.max(0, value) / top) * 100}%`, minHeight: value > 0 ? 4 : 2 }}
              />
            </div>
            <span className="tabular mt-1 font-mono text-[0.8125rem] font-semibold leading-none text-ink">{value}</span>
            {hasPointers && <Pointers names={namesAt(part.pointers, i)} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function Grid({ part }: { part: Extract<Part, { kind: "grid" }> }) {
  const cols = part.rows[0]?.length ?? 0;
  const labelled = part.rowLabels !== undefined;
  return (
    <div>
      <PartLabel>{part.label}</PartLabel>
      <div
        className="inline-grid gap-0.5"
        style={{ gridTemplateColumns: `${labelled ? "auto " : ""}repeat(${cols}, minmax(1.9rem, auto))` }}
      >
        {part.colLabels && (
          <>
            {labelled && <span />}
            {part.colLabels.map((label, c) => (
              <span key={c} className="pb-0.5 text-center font-mono text-[0.75rem] font-semibold text-ink-soft">
                {label}
              </span>
            ))}
          </>
        )}
        {part.rows.map((row, r) => (
          <div key={r} className="contents">
            {labelled && (
              <span className="grid place-items-center pr-1.5 font-mono text-[0.75rem] font-semibold text-ink-soft">{part.rowLabels?.[r]}</span>
            )}
            {row.map((value, c) => (
              <span
                key={c}
                className={`grid h-[1.9rem] place-items-center rounded-[5px] border-2 px-1 font-mono text-[0.8125rem] font-semibold transition-colors duration-200 ${paint(part.tones?.[`${r},${c}`])}`}
              >
                {value}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Dict({ part }: { part: Extract<Part, { kind: "map" }> }) {
  return (
    <div>
      <PartLabel>{part.label}</PartLabel>
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border-2 border-dashed border-ink/30 p-1.5">
        {part.entries.length === 0 && <span className="px-1.5 text-sm text-ink-soft">empty</span>}
        {part.entries.map(([key, value]) => (
          <span
            key={String(key)}
            className={`inline-flex items-center gap-1 rounded-md border-2 px-2 py-1 font-mono text-[0.8125rem] font-semibold transition-colors duration-200 ${paint(part.tones?.[String(key)])}`}
          >
            {key}
            <ArrowRight size={12} strokeWidth={3} aria-hidden />
            {value}
          </span>
        ))}
      </div>
    </div>
  );
}

function Intervals({ part }: { part: Extract<Part, { kind: "intervals" }> }) {
  const lo = Math.min(...part.items.map(([s]) => s));
  const hi = Math.max(...part.items.map(([, e]) => e));
  const width = Math.max(1, hi - lo);
  return (
    <div>
      <PartLabel>{part.label}</PartLabel>
      <div className="space-y-1 rounded-lg border-2 border-dashed border-ink/30 px-3 py-2">
        {part.items.map(([start, end], i) => (
          <div key={i} className="relative h-7">
            <span
              className={`absolute inset-y-0 grid min-w-12 place-items-center rounded-md border-2 font-mono text-[0.75rem] font-semibold transition-all duration-300 ${paint(part.tones?.[i])}`}
              style={{ left: `${((start - lo) / width) * 82}%`, width: `${Math.max(((end - start) / width) * 82, 0)}%` }}
            >
              {start}, {end}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A linked list: nodes left to right, an arrow for every link. */
function Chain({ part }: { part: Extract<Part, { kind: "chain" }> }) {
  const n = part.values.length;
  const hasPointers = part.pointers !== undefined;
  const loops = part.loopTo !== undefined && n > 0;
  const atNone = namesAt(part.pointers, n);
  return (
    <div>
      <PartLabel>{part.label}</PartLabel>
      <div className="flex flex-wrap items-start gap-y-2">
        {part.values.map((value, i) => (
          <div key={i} className="flex items-start">
            <div className="flex flex-col items-center">
              <span
                className={`grid h-10 min-w-10 place-items-center rounded-full border-2 px-2.5 font-mono text-[0.9375rem] font-semibold transition-colors duration-200 ${paint(part.tones?.[i])}`}
              >
                {value}
              </span>
              {hasPointers && <Pointers names={namesAt(part.pointers, i)} />}
            </div>
            <span className="grid h-10 w-7 place-items-center text-ink">
              <ArrowRight size={16} strokeWidth={3} aria-hidden />
              <span className="sr-only">links to</span>
            </span>
          </div>
        ))}
        {loops ? (
          <span className="inline-flex h-10 items-center gap-1.5 rounded-md border-2 border-dashed border-flame-700 px-2.5 font-mono text-[0.8125rem] font-semibold text-flame-700">
            <CornerDownLeft size={14} strokeWidth={3} aria-hidden />
            back to {part.values[part.loopTo!]}
          </span>
        ) : (
          <div className="flex flex-col items-center">
            <span className="grid h-10 place-items-center rounded-md border-2 border-dashed border-ink/30 px-2.5 font-mono text-[0.8125rem] font-semibold text-ink-soft">
              None
            </span>
            {hasPointers && <Pointers names={atNone} />}
          </div>
        )}
      </div>
    </div>
  );
}

const TREE_COLUMN = 46;
const TREE_ROW = 62;
const TREE_NODE = 40;

/** A binary tree: each node above and between its children. */
function Tree({ part }: { part: Extract<Part, { kind: "tree" }> }) {
  const spots = layoutTree(part.values);
  const byIndex = new Map(spots.map((spot) => [spot.index, spot]));
  const depth = Math.max(0, ...spots.map((spot) => spot.depth));
  const hasPointers = part.pointers !== undefined;
  const width = Math.max(1, spots.length) * TREE_COLUMN;
  const height = depth * TREE_ROW + TREE_NODE + (hasPointers ? 34 : 4);
  const centre = (column: number) => column * TREE_COLUMN + TREE_COLUMN / 2;
  return (
    <div>
      <PartLabel>{part.label}</PartLabel>
      {spots.length === 0 ? (
        <span className="grid h-10 w-fit place-items-center rounded-md border-2 border-dashed border-ink/30 px-3 text-sm text-ink-soft">empty tree</span>
      ) : (
        <div className="relative" style={{ width, height }}>
          <svg className="absolute inset-0 text-ink" width={width} height={height} aria-hidden>
            {spots
              .filter((spot) => spot.parent >= 0)
              .map((spot) => {
                const parent = byIndex.get(spot.parent)!;
                return (
                  <line
                    key={spot.index}
                    x1={centre(parent.column)}
                    y1={parent.depth * TREE_ROW + TREE_NODE / 2}
                    x2={centre(spot.column)}
                    y2={spot.depth * TREE_ROW + TREE_NODE / 2}
                    stroke="currentColor"
                    strokeWidth={2}
                  />
                );
              })}
          </svg>
          {spots.map((spot) => (
            <div
              key={spot.index}
              className="absolute flex flex-col items-center"
              style={{ left: centre(spot.column) - TREE_NODE / 2, top: spot.depth * TREE_ROW, width: TREE_NODE }}
            >
              <span
                className={`grid place-items-center rounded-full border-2 font-mono text-[0.875rem] font-semibold transition-colors duration-200 ${paint(part.tones?.[spot.index])}`}
                style={{ width: TREE_NODE, height: TREE_NODE }}
              >
                {spot.value}
              </span>
              {hasPointers && <Pointers names={namesAt(part.pointers, spot.index)} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Value({ part }: { part: Extract<Part, { kind: "text" }> }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="label text-[0.75rem] text-ink-soft">{part.label}</span>
      <span className={`rounded-md border-2 px-2 py-0.5 font-mono text-[0.9375rem] font-semibold transition-colors duration-200 ${paint(part.tone)}`}>
        {part.value}
      </span>
    </span>
  );
}

/** One frame drawn out. Runs of text parts share a line. */
export function FramePicture({ frame }: { frame: Frame }) {
  type TextPart = Extract<Part, { kind: "text" }>;
  const blocks: (Exclude<Part, TextPart> | TextPart[])[] = [];
  for (const part of frame.parts) {
    const previous = blocks[blocks.length - 1];
    if (part.kind !== "text") blocks.push(part);
    else if (Array.isArray(previous)) previous.push(part);
    else blocks.push([part]);
  }
  return (
    <div className="space-y-3.5">
      {blocks.map((block, i) =>
        Array.isArray(block) ? (
          <div key={i} className="flex flex-wrap gap-x-5 gap-y-2">
            {block.map((part, j) => (
              <Value key={j} part={part} />
            ))}
          </div>
        ) : block.kind === "cells" ? (
          <Cells key={i} part={block} />
        ) : block.kind === "bars" ? (
          <Bars key={i} part={block} />
        ) : block.kind === "grid" ? (
          <Grid key={i} part={block} />
        ) : block.kind === "map" ? (
          <Dict key={i} part={block} />
        ) : block.kind === "chain" ? (
          <Chain key={i} part={block} />
        ) : block.kind === "tree" ? (
          <Tree key={i} part={block} />
        ) : (
          <Intervals key={i} part={block} />
        ),
      )}
    </div>
  );
}

const STEP_MS = 2400;

/** A flip book with transport controls. */
export function FilmViewer({ frames, name }: { frames: Frame[]; name: string }) {
  const [at, setAt] = useState(0);
  const [wantsPlay, setWantsPlay] = useState(false);
  const last = frames.length - 1;
  const atEnd = at >= last;
  // Playback stops by itself at the last frame.
  const playing = wantsPlay && !atEnd;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setAt((i) => Math.min(i + 1, last)), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [playing, at, last]);

  const frame = frames[Math.min(at, last)];
  /** Moves by hand, which always takes over from playback. */
  const step = (to: number) => {
    setWantsPlay(false);
    setAt(Math.max(0, Math.min(to, last)));
  };

  return (
    <section
      aria-label={name}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") step(at + 1);
        if (event.key === "ArrowLeft") step(at - 1);
      }}
    >
      <div className="flex items-center gap-2">
        <button type="button" className="btn btn-cream btn-sm px-2.5" onClick={() => step(at - 1)} disabled={at === 0} aria-label="Previous step">
          <ChevronLeft size={18} strokeWidth={3} aria-hidden />
        </button>
        <button
          type="button"
          className="btn btn-sun btn-sm min-w-[6.5rem]"
          onClick={() => {
            if (atEnd) {
              setAt(0);
              setWantsPlay(true);
            } else setWantsPlay(!playing);
          }}
        >
          {atEnd ? <RotateCcw size={15} strokeWidth={3} aria-hidden /> : playing ? <Pause size={15} strokeWidth={3} aria-hidden /> : <Play size={15} strokeWidth={3} aria-hidden />}
          {atEnd ? "Replay" : playing ? "Pause" : "Play"}
        </button>
        <button type="button" className="btn btn-cream btn-sm px-2.5" onClick={() => step(at + 1)} disabled={atEnd} aria-label="Next step">
          <ChevronRight size={18} strokeWidth={3} aria-hidden />
        </button>
        <p className="tabular label ml-auto whitespace-nowrap text-ink-soft">
          <span className="max-[26rem]:sr-only">Step </span>
          {at + 1} of {frames.length}
        </p>
      </div>

      {/* One segment per frame; doubles as a scrubber. */}
      <div className="mt-3 flex gap-[3px]">
        {frames.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Go to step ${i + 1}`}
            aria-current={i === at ? "step" : undefined}
            onClick={() => step(i)}
            className="group h-4 flex-1 py-1"
          >
            <span className={`block h-full rounded-full transition-colors ${i <= at ? "bg-flame-600" : "bg-ink/15 group-hover:bg-ink/35"}`} />
          </button>
        ))}
      </div>

      <p aria-live="polite" className="mt-3 min-h-[4.75rem] text-[1.0625rem] leading-snug font-medium text-ink">
        {frame.note}
      </p>
      <div className="mt-1 overflow-x-auto pb-1">
        <FramePicture frame={frame} />
      </div>
    </section>
  );
}

/** The same picture on a loop with no controls, for showing a film off. */
export function FilmLoop({ frames, stepMs = 1700 }: { frames: Frame[]; stepMs?: number }) {
  const [at, setAt] = useState(0);
  const still = useReducedMotion();
  useEffect(() => {
    if (still) return;
    const timer = window.setInterval(() => setAt((i) => (i + 1) % frames.length), stepMs);
    return () => window.clearInterval(timer);
  }, [frames.length, stepMs, still]);
  return (
    <div aria-hidden>
      <FramePicture frame={frames[at]} />
    </div>
  );
}
