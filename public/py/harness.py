"""Runs a player's solution against a level's tests.

Loaded once into Pyodide in the browser, and used by scripts/validate-levels.mts
under plain CPython, so both environments judge a solution the same way.
"""

import copy
import io
import json
import math
import sys
import time
import traceback


def _norm(value):
    """Tuples become lists so (0, 1) and [0, 1] compare equal."""
    if isinstance(value, (tuple, list)):
        return [_norm(v) for v in value]
    if isinstance(value, (set, frozenset)):
        return sorted((_norm(v) for v in value), key=repr)
    if isinstance(value, dict):
        return {str(k): _norm(v) for k, v in value.items()}
    return value


def _key(value):
    return json.dumps(value, sort_keys=True, default=repr)


def _same(got, expected, mode):
    got = _norm(got)
    expected = _norm(expected)
    if mode == "float":
        try:
            return math.isclose(float(got), float(expected), rel_tol=1e-6, abs_tol=1e-6)
        except (TypeError, ValueError):
            return False
    if mode == "unordered":
        if not isinstance(got, list) or not isinstance(expected, list):
            return False
        return sorted(_key(v) for v in got) == sorted(_key(v) for v in expected)
    if mode == "unordered_nested":
        if not isinstance(got, list) or not isinstance(expected, list):
            return False
        try:
            g = sorted(_key(sorted(v, key=_key)) for v in got)
            e = sorted(_key(sorted(v, key=_key)) for v in expected)
        except TypeError:
            return False
        return g == e
    # exact: True is not 1, even though Python says True == 1
    if isinstance(expected, bool) != isinstance(got, bool):
        return False
    return got == expected


def _short(value, limit=240):
    try:
        text = repr(value)
    except Exception:  # a broken __repr__ should not sink the run
        text = "<unprintable>"
    if len(text) > limit:
        text = text[: limit - 1] + "…"
    return text


def _explain(exc):
    """The error, with only the player's own lines of the traceback."""
    if isinstance(exc, SyntaxError):
        where = f"line {exc.lineno}" if exc.lineno else "your code"
        line = (exc.text or "").rstrip()
        out = f"SyntaxError on {where}: {exc.msg}"
        if line:
            out += f"\n    {line.strip()}"
        return out
    lines = []
    tb = exc.__traceback__
    for frame in traceback.extract_tb(tb):
        if frame.filename == "solution.py":
            lines.append(f"line {frame.lineno}, in {frame.name}: {frame.line or ''}".rstrip())
    name = type(exc).__name__
    message = str(exc)
    if isinstance(exc, RecursionError):
        message = "the function called itself too many times (missing or unreachable base case?)"
    head = f"{name}: {message}" if message else name
    if lines:
        return head + "\n    " + "\n    ".join(lines[-4:])
    return head


def rr_run(code, fn_name, tests_json, mode="exact"):
    """Returns JSON: {"fatal": str|None, "results": [...]}.

    Each result: ok, args, expected, got, error, stdout, ms.
    """
    tests = json.loads(tests_json)
    results = []
    namespace = {"__name__": "__rr__"}
    buffer = io.StringIO()
    real_stdout = sys.stdout
    sys.stdout = buffer
    try:
        try:
            exec(compile(code, "solution.py", "exec"), namespace)
        except BaseException as exc:  # noqa: BLE001 - player code can raise anything
            return json.dumps(
                {"fatal": _explain(exc), "stdout": buffer.getvalue()[-1500:], "results": []}
            )
        fn = namespace.get(fn_name)
        if not callable(fn):
            return json.dumps(
                {
                    "fatal": f"No function named {fn_name}() found. Keep the def line from the starter code.",
                    "stdout": buffer.getvalue()[-1500:],
                    "results": [],
                }
            )
        for test in tests:
            buffer.seek(0)
            buffer.truncate(0)
            # eval() is deliberate here. argsPy / expectedPy come from this repo's own
            # level files (never from a player or the network) and build inputs too big
            # to write as JSON, like list(range(20000)). The player's code is exec'd above
            # regardless: this whole module runs inside the player's own browser sandbox.
            args = eval(test["argsPy"], {}) if "argsPy" in test else test["args"]
            expected = eval(test["expectedPy"], {}) if "expectedPy" in test else test["expected"]
            args = list(args)
            call_args = copy.deepcopy(args)
            error = None
            got = None
            started = time.perf_counter()
            try:
                got = fn(*call_args)
            except BaseException as exc:  # noqa: BLE001
                error = _explain(exc)
            elapsed_ms = (time.perf_counter() - started) * 1000
            ok = error is None and _same(got, expected, mode)
            results.append(
                {
                    "ok": ok,
                    "args": ", ".join(_short(a, 160) for a in args),
                    "expected": _short(expected),
                    "got": None if error else _short(got),
                    "error": error,
                    "stdout": buffer.getvalue()[-1500:],
                    "ms": round(elapsed_ms, 1),
                }
            )
    finally:
        sys.stdout = real_stdout
    return json.dumps({"fatal": None, "results": results})
