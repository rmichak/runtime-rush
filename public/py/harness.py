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


# Every node made during a test, kept until the test is over. Freeing a chain of
# nodes frees each one from inside the one before it, and the browser's Python
# has a small stack: a chain of a few thousand would overflow it. Holding them
# all, then cutting every link before letting go, frees them one at a time.
_LIVE_NODES = []


def _release_nodes():
    for node in _LIVE_NODES:
        for link in ("next", "left", "right"):
            try:
                if link in node.__dict__:
                    setattr(node, link, None)
            except Exception:  # noqa: BLE001 - a player may have changed the node in odd ways
                pass
    _LIVE_NODES.clear()


class ListNode:
    """One link of a linked list. Linked-list levels hand these to your function."""

    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
        _LIVE_NODES.append(self)

    def __repr__(self):
        values, node, seen = [], self, 0
        while node is not None and seen < 12:
            values.append(repr(getattr(node, "val", "?")))
            node = getattr(node, "next", None)
            seen += 1
        return "ListNode(" + " -> ".join(values) + (" -> ..." if node is not None else "") + ")"


class TreeNode:
    """One node of a binary tree. Tree levels hand these to your function."""

    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
        _LIVE_NODES.append(self)

    def __repr__(self):
        return f"TreeNode({self.val!r})"


_NODE_LIMIT = 200_000


def _to_linked(values):
    head = None
    for value in reversed(values):
        head = ListNode(value, head)
    return head


def _to_linked_cycle(spec):
    values, pos = spec
    nodes = [ListNode(value) for value in values]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if nodes and pos is not None and 0 <= pos < len(nodes):
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None


def _from_linked(node):
    if node is None:
        return []
    if not hasattr(node, "next"):
        return node  # not a node at all: leave it, so the mismatch is shown as it is
    out, seen = [], set()
    while node is not None:
        if id(node) in seen:
            raise ValueError("the returned list loops back on itself")
        seen.add(id(node))
        out.append(getattr(node, "val", None))
        node = getattr(node, "next", None)
        if len(out) > _NODE_LIMIT:
            raise ValueError("the returned list is far too long")
    return out


def _to_tree(values):
    """Level order, None for a missing child, the way interview sites write trees."""
    if not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    queue, head, i = [root], 0, 1
    while head < len(queue) and i < len(values):
        node = queue[head]
        head += 1
        if i < len(values) and values[i] is not None:
            node.left = TreeNode(values[i])
            queue.append(node.left)
        i += 1
        if i < len(values) and values[i] is not None:
            node.right = TreeNode(values[i])
            queue.append(node.right)
        i += 1
    return root


def _from_tree(root):
    if root is None:
        return []
    if not hasattr(root, "left"):
        return root
    out, queue, head, seen = [], [root], 0, set()
    while head < len(queue):
        node = queue[head]
        head += 1
        if node is None:
            out.append(None)
            continue
        if id(node) in seen:
            raise ValueError("the returned tree loops back on itself")
        seen.add(id(node))
        out.append(getattr(node, "val", None))
        queue.append(getattr(node, "left", None))
        queue.append(getattr(node, "right", None))
        if len(out) > _NODE_LIMIT:
            raise ValueError("the returned tree is far too big")
    while out and out[-1] is None:
        out.pop()
    return out


_BUILD = {"linked": _to_linked, "linked-cycle": _to_linked_cycle, "tree": _to_tree}
_UNBUILD = {"linked": _from_linked, "tree": _from_tree}


def _run_ops(cls, ops, op_args):
    """Builds one object and calls its methods in order. Returns what each call gave back."""
    instance = cls(*op_args[0])
    out = [None]
    for name, call_args in zip(ops[1:], op_args[1:]):
        out.append(getattr(instance, name)(*call_args))
    return out


def _ops_text(ops, op_args, limit=320):
    """A class test written the way a person would type it: Stack(); push(3); pop()"""
    try:
        calls = [f"{name}({', '.join(_short(a, 60) for a in call_args)})" for name, call_args in zip(ops, op_args)]
    except Exception:  # a malformed test should still show something
        return _short([ops, op_args], limit)
    text = "; ".join(calls)
    return text if len(text) <= limit else text[: limit - 1] + "…"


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
        message = (
            "Python stopped after about 1,000 calls nested inside each other. Either a base case is missing "
            "or never reached, or the input is deeper than recursion can go: try a loop with your own stack"
        )
    head = f"{name}: {message}" if message else name
    if lines:
        return head + "\n    " + "\n    ".join(lines[-4:])
    return head


def rr_run(code, fn_name, tests_json, mode="exact", io_json="null"):
    """Returns JSON: {"fatal": str|None, "results": [...]}.

    Each result: ok, args, expected, got, error, stdout, ms.
    io describes levels whose arguments or result are linked lists or trees,
    or that test a class instead of a function. See LevelIO in src/content/types.ts.
    """
    tests = json.loads(tests_json)
    shape = json.loads(io_json) if io_json else None
    shape = shape if isinstance(shape, dict) else {}
    kinds = shape.get("args") or []
    result_kind = shape.get("result") or "plain"
    as_ops = shape.get("call") == "ops"
    results = []
    namespace = {"__name__": "__rr__", "ListNode": ListNode, "TreeNode": TreeNode}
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
                    "fatal": f"No class named {fn_name} found. Keep the class line from the starter code."
                    if as_ops
                    else f"No function named {fn_name}() found. Keep the def line from the starter code.",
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
                if as_ops:
                    got = _run_ops(fn, call_args[0], call_args[1])
                else:
                    built = [
                        _BUILD[kinds[i]](value) if i < len(kinds) and kinds[i] in _BUILD else value
                        for i, value in enumerate(call_args)
                    ]
                    got = fn(*built)
                    if result_kind in _UNBUILD:
                        got = _UNBUILD[result_kind](got)
            except BaseException as exc:  # noqa: BLE001
                error = _explain(exc)
            elapsed_ms = (time.perf_counter() - started) * 1000
            try:
                ok = error is None and _same(got, expected, mode)
                results.append(
                    {
                        "ok": ok,
                        "args": _ops_text(args[0], args[1]) if as_ops else ", ".join(_short(a, 160) for a in args),
                        "expected": _short(expected),
                        "got": None if error else _short(got),
                        "error": error,
                        "stdout": buffer.getvalue()[-1500:],
                        "ms": round(elapsed_ms, 1),
                    }
                )
            finally:
                built = got = None
                _release_nodes()
    finally:
        sys.stdout = real_stdout
        _release_nodes()
    return json.dumps({"fatal": None, "results": results})
