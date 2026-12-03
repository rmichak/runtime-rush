/*
 * Runs the player's Python off the main thread. Python itself is Pyodide
 * (CPython compiled to WebAssembly), so nothing the player types leaves the
 * browser, and a runaway loop is stopped by terminating this worker.
 */
// This file is a module worker: Pyodide 314 ships as an ES module and its
// classic build no longer loads through importScripts.
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";

let run = null;

const boot = (async () => {
  // Imported here rather than at the top, so a blocked or unreachable CDN is
  // reported as a boot error with a reason instead of failing silently.
  const { loadPyodide } = await import(`${PYODIDE}pyodide.mjs`);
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
  const { id, code, fn, tests, mode, io } = event.data;
  try {
    const json = run(code, fn, JSON.stringify(tests), mode, JSON.stringify(io ?? null));
    postMessage({ type: "result", id, outcome: JSON.parse(json) });
  } catch (error) {
    // A stack overflow can leave Python unusable, so the page starts a fresh one.
    const overflow = /Maximum call stack|too much recursion/i.test(String(error));
    const fatal = overflow
      ? "Python ran out of room: something went thousands of levels deep, such as a very long chain of objects or very deep recursion. Python has been restarted, so you can run again."
      : String(error);
    postMessage({ type: "result", id, outcome: { fatal, results: [], restart: overflow } });
  }
};
