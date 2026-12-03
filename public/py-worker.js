/*
 * Runs the player's Python off the main thread. Python itself is Pyodide
 * (CPython compiled to WebAssembly), so nothing the player types leaves the
 * browser, and a runaway loop is stopped by terminating this worker.
 */
import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";

// This file is a module worker: Pyodide 314 ships as an ES module and its
// classic build no longer loads through importScripts.
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";

let run = null;

const boot = (async () => {
  const pyodide = await loadPyodide({ indexURL: PYODIDE });
  const harness = await (await fetch("/py/harness.py")).text();
  pyodide.runPython(harness);
  run = pyodide.globals.get("rr_run");
  postMessage({ type: "ready" });
})().catch((error) => {
  postMessage({ type: "boot-error", message: String(error && error.message ? error.message : error) });
});

self.onmessage = async (event) => {
  await boot;
  if (!run) return; // boot failed and was already reported
  const { id, code, fn, tests, mode } = event.data;
  try {
    const json = run(code, fn, JSON.stringify(tests), mode);
    postMessage({ type: "result", id, outcome: JSON.parse(json) });
  } catch (error) {
    postMessage({ type: "result", id, outcome: { fatal: String(error), results: [] } });
  }
};
