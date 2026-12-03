"use client";

import { useEffect, useRef } from "react";
import { GLYPH_HEIGHT, glyph } from "@/lib/client/dmd-font";

/** Dot brightness: 0 is off, 3 is full. Real displays had a handful of shades. */
export type Shade = 0 | 1 | 2 | 3;

export interface TextOptions {
  /** Each font dot becomes scale x scale display dots. */
  scale?: number;
  shade?: Shade;
}

/** The display's memory: one brightness per dot. Draw into it every frame. */
export class DmdBuffer {
  readonly dots: Uint8Array;

  constructor(
    readonly cols: number,
    readonly rows: number,
  ) {
    this.dots = new Uint8Array(cols * rows);
  }

  clear(): void {
    this.dots.fill(0);
  }

  set(x: number, y: number, shade: Shade = 3): void {
    if (x >= 0 && y >= 0 && x < this.cols && y < this.rows) this.dots[y * this.cols + x] = shade;
  }

  rect(x: number, y: number, w: number, h: number, shade: Shade = 3): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, shade);
  }

  /** Width of a string in dots, including the gaps between glyphs. */
  measure(str: string, scale = 1): number {
    let width = 0;
    for (const ch of str) width += (glyph(ch)[0].length + 1) * scale;
    return Math.max(0, width - scale);
  }

  /** Draws text with its top-left at (x, y). Returns the x just past it. */
  text(str: string, x: number, y: number, { scale = 1, shade = 3 }: TextOptions = {}): number {
    let cx = Math.round(x);
    const cy = Math.round(y);
    for (const ch of str) {
      const rows = glyph(ch);
      for (let r = 0; r < GLYPH_HEIGHT; r++) {
        const row = rows[r];
        for (let c = 0; c < row.length; c++) {
          if (row[c] === "#") this.rect(cx + c * scale, cy + r * scale, scale, scale, shade);
        }
      }
      cx += (rows[0].length + 1) * scale;
    }
    return cx;
  }

  center(str: string, y: number, opts: TextOptions = {}): void {
    this.text(str, (this.cols - this.measure(str, opts.scale)) / 2, y, opts);
  }

  right(str: string, xRight: number, y: number, opts: TextOptions = {}): void {
    this.text(str, xRight - this.measure(str, opts.scale) + 1, y, opts);
  }
}

export type DmdDraw = (buffer: DmdBuffer, timeMs: number) => void;

interface DmdProps {
  cols: number;
  rows: number;
  /** Called about 24 times a second. Clear the buffer and draw the current frame. */
  draw: DmdDraw;
  /** What the display is showing, for people who cannot see it. */
  label: string;
  className?: string;
}

const SHADES = ["oklch(0.3 0.09 48 / 0.55)", "oklch(0.5 0.15 46)", "oklch(0.7 0.19 50)", "oklch(0.8 0.18 62)"];
const GLASS = "oklch(0.13 0.02 50)";

/**
 * A plasma dot-matrix display. The picture is computed as a grid of dots and
 * painted dot by dot onto a canvas, so text, counters and wipes all share the
 * same grain a real display has.
 */
export function Dmd({ cols, rows, draw, label, className }: DmdProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const drawRef = useRef(draw);

  useEffect(() => {
    drawRef.current = draw;
  }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !frame || !context) return;

    const buffer = new DmdBuffer(cols, rows);
    const last = new Uint8Array(cols * rows).fill(255);
    let pitch = 0;
    let scale = 0;
    let padX = 0;
    let padY = 0;
    let sprites: HTMLCanvasElement[] = [];
    let tick = 0;
    let lastPaint = 0;

    // One small picture per brightness, stamped for every dot.
    const buildSprites = () => {
      sprites = SHADES.map((color, shade) => {
        const sprite = document.createElement("canvas");
        sprite.width = sprite.height = pitch;
        const g = sprite.getContext("2d")!;
        g.fillStyle = GLASS;
        g.fillRect(0, 0, pitch, pitch);
        g.fillStyle = color;
        g.beginPath();
        // Small dots are drawn fuller, or a fine grid reads as dim.
        const lit = pitch <= 3 ? 0.5 : 0.42;
        g.arc(pitch / 2, pitch / 2, Math.max(0.6, pitch * (shade === 0 ? 0.3 : lit)), 0, Math.PI * 2);
        g.fill();
        return sprite;
      });
    };

    // Every dot gets a whole number of screen pixels, and the canvas is shown at exactly
    // that size. Stretching it to fill would smear the grid. Whatever room is left over
    // is filled with more unlit dots, so the picture sits centred on a display that
    // still reaches the edge of its glass.
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      const wide = Math.floor(frame.clientWidth * ratio);
      const tall = Math.floor((wide * rows) / cols);
      const next = Math.max(1, Math.floor(wide / cols));
      if (next === pitch && ratio === scale && canvas.width === Math.floor(wide / next) * next) return;
      pitch = next;
      scale = ratio;
      const allCols = Math.max(cols, Math.floor(wide / pitch));
      const allRows = Math.max(rows, Math.floor(tall / pitch));
      padX = Math.floor((allCols - cols) / 2) * pitch;
      padY = Math.floor((allRows - rows) / 2) * pitch;
      canvas.width = allCols * pitch;
      canvas.height = allRows * pitch;
      canvas.style.width = `${canvas.width / ratio}px`;
      canvas.style.height = `${canvas.height / ratio}px`;
      // Centred by whole screen pixels. Half a pixel of offset would blur every dot.
      canvas.style.left = `${Math.floor((wide - canvas.width) / 2) / ratio}px`;
      canvas.style.top = `${Math.floor((tall - canvas.height) / 2) / ratio}px`;
      buildSprites();
      const unlit = context.createPattern(sprites[0], "repeat");
      if (unlit) {
        context.fillStyle = unlit;
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      last.fill(255); // repaint everything at the new size
    };

    const paint = (time: number) => {
      tick = requestAnimationFrame(paint);
      if (time - lastPaint < 40 || pitch === 0) return;
      lastPaint = time;
      buffer.clear();
      drawRef.current(buffer, time);
      for (let i = 0; i < buffer.dots.length; i++) {
        const shade = buffer.dots[i];
        if (shade === last[i]) continue;
        last[i] = shade;
        context.drawImage(sprites[shade], padX + (i % cols) * pitch, padY + Math.floor(i / cols) * pitch);
      }
    };

    const observer = new ResizeObserver(resize);
    observer.observe(frame);
    window.addEventListener("resize", resize); // also fires when the window moves to another screen
    resize();
    tick = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(tick);
      window.removeEventListener("resize", resize);
      observer.disconnect();
    };
  }, [cols, rows]);

  return (
    <div className={`bezel ${className ?? ""}`}>
      {/* The frame keeps the display's shape. The canvas is placed inside it and cannot push it around.
          The minimum width stops it collapsing to nothing in a container that shrinks to fit its content. */}
      <div ref={frameRef} className="relative w-full overflow-hidden" style={{ aspectRatio: `${cols} / ${rows}`, minWidth: cols }}>
        <canvas ref={canvasRef} role="img" aria-label={label} className="absolute left-0 top-0 block h-full w-full rounded-[4px]" />
      </div>
    </div>
  );
}
