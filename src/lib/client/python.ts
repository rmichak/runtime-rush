"use client";

import { useSyncExternalStore } from "react";
import type { Comparator, LevelIO, TestCase } from "@/content/types";
import type { RunOutcome } from "@/lib/types";

export type PythonStatus = "cold" | "booting" | "ready" | "broken";

export interface RunJob {
  code: string;
  fn: string;
  tests: TestCase[];
  mode: Comparator;
  /** Set for levels that pass linked lists or trees, or that test a class. */
  io?: LevelIO;
}

/** A whole test run is stopped after this long. Catches infinite loops and slow brute force. */
export const RUN_LIMIT_MS = 10_000;

/**
 * Owns the Web Worker that runs Python. If a run takes too long the worker is
 * terminated, which is the only way to stop Python mid-loop, and a fresh one
 * starts warming up straight away.
 */
class PythonRunner {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private waiting = new Map<number, (outcome: RunOutcome) => void>();
  private nextId = 1;
  private listeners = new Set<() => void>();
  status: PythonStatus = "cold";

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private setStatus(status: PythonStatus) {
    this.status = status;
    this.listeners.forEach((fn) => fn());
  }

  /** Starts loading Python if it is not loaded. Safe to call often. */
  boot(): Promise<void> {
    if (this.ready) return this.ready;
    this.setStatus("booting");
    const worker = new Worker("/py-worker.js", { type: "module" });
    this.worker = worker;
    this.ready = new Promise<void>((resolve, reject) => {
      worker.onmessage = (event: MessageEvent) => {
        const message = event.data;
        if (message.type === "ready") {
          this.setStatus("ready");
          resolve();
        } else if (message.type === "boot-error") {
          this.setStatus("broken");
          reject(new Error(message.message));
        } else if (message.type === "result") {
          const outcome = message.outcome as RunOutcome;
          this.waiting.get(message.id)?.(outcome);
          this.waiting.delete(message.id);
          if (outcome.restart) {
            this.reset();
            this.setStatus("cold");
            void this.boot().catch(() => undefined);
          }
        }
      };
      worker.onerror = () => {
        this.setStatus("broken");
        reject(new Error("The Python worker failed to load."));
      };
    });
    this.ready.catch(() => this.reset());
    return this.ready;
  }

  private reset() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
  }

  async run(job: RunJob): Promise<RunOutcome> {
    try {
      await this.boot();
    } catch {
      return {
        fatal: "Python could not start in this browser. Check your connection and reload the page.",
        results: [],
      };
    }
    const id = this.nextId++;
    return new Promise<RunOutcome>((resolve) => {
      const timer = window.setTimeout(() => {
        this.waiting.delete(id);
        this.reset();
        this.setStatus("cold");
        void this.boot().catch(() => undefined);
        resolve({
          fatal: `Stopped after ${RUN_LIMIT_MS / 1000} seconds. Either a loop never ends, or the approach is too slow for the big inputs.`,
          results: [],
          timedOut: true,
        });
      }, RUN_LIMIT_MS);
      this.waiting.set(id, (outcome) => {
        window.clearTimeout(timer);
        resolve(outcome);
      });
      this.worker!.postMessage({ id, ...job });
    });
  }
}

export const python = new PythonRunner();

export function usePythonStatus(): PythonStatus {
  return useSyncExternalStore(
    python.subscribe,
    () => python.status,
    () => "cold" as PythonStatus,
  );
}
