"""Runs public/py/harness.py under plain CPython. Used by validate-levels.ts.

stdin:  JSON {"code": str, "fn": str, "tests": [...], "mode": str, "io": {...} | null}
stdout: the harness's JSON result
"""

import json
import pathlib
import sys

harness = pathlib.Path(__file__).resolve().parent.parent / "public" / "py" / "harness.py"
namespace = {}
exec(compile(harness.read_text(), str(harness), "exec"), namespace)

job = json.loads(sys.stdin.read())
sys.stdout.write(
    namespace["rr_run"](job["code"], job["fn"], json.dumps(job["tests"]), job["mode"], json.dumps(job.get("io")))
)
