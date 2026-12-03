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

const SHADES = ["oklch(0.3 0.09 48 / 0.55)", "oklch(0.5 0.15 46)", "oklch(0.66 0.19 48)", "oklch(0.8 0.18 62)"];
const GLASS = "oklch(0.13 0.02 50)";

/**
 * A plasma dot-matrix display. The picture is computed as a grid of dots and
 * painted dot by dot onto a canvas, so text, counters and wipes all share the
 * same grain a real display has.
 */
export function Dmd({ cols, rows, draw, label, className }: DmdProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);

  useEffect(() => {
    drawRef.current = draw;
  }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const buffer = new DmdBuffer(cols, rows);
    const last = new Uint8Array(cols * rows).fill(255);
    let pitch = 0;
    let sprites: HTMLCanvasElement[] = [];
    let frame = 0;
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
        g.arc(pitch / 2, pitch / 2, Math.max(0.6, pitch * (shade === 0 ? 0.3 : 0.42)), 0, Math.PI * 2);
        g.fill();
        return sprite;
      });
    };

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      const next = Math.max(1, Math.floor((canvas.clientWidth * ratio) / cols));
      if (next === pitch) return;
      pitch = next;
      canvas.width = pitch * cols;
      canvas.height = pitch * rows;
      buildSprites();
      last.fill(255); // repaint everything at the new size
    };

    const paint = (time: number) => {
      frame = requestAnimationFrame(paint);
      if (time - lastPaint < 40 || pitch === 0) return;
      lastPaint = time;
      buffer.clear();
      drawRef.current(buffer, time);
      for (let i = 0; i < buffer.dots.length; i++) {
        const shade = buffer.dots[i];
        if (shade === last[i]) continue;
        last[i] = shade;
        context.drawImage(sprites[shade], (i % cols) * pitch, Math.floor(i / cols) * pitch);
      }
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    frame = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [cols, rows]);

  return (
    <div className={`bezel ${className ?? ""}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        className="block w-full rounded-[4px]"
        style={{ aspectRatio: `${cols} / ${rows}`, imageRendering: "pixelated" }}
      />
    </div>
  );
}
