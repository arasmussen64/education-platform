"""Loads the paper lab base's checkers (content/lab-bases/paper/) for their
tests, and runs one in this process the way a lab's check runs it.

Each checker is one Python file with no .py ending, run in the lab as
`sheet-check PART SHEET REF --quiet` and so on. Running it here, with its
printing caught, takes milliseconds where a new Python each time would take
a tenth of a second, so the tests can try every case against every check.
"""

import contextlib
import importlib.machinery
import importlib.util
import io
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAPER = ROOT / "content" / "lab-bases" / "paper"
CASES = Path(__file__).resolve().parent / "paper_cases"
CHECKERS = ["sheet-check", "design-check", "av-check", "clock-check"]


def load(name: str, env: dict[str, str] | None = None):
    """The checker as a module. `env` is set while it loads: design-check
    reads its words files then, as it does when the lab runs it."""
    saved = {key: os.environ.get(key) for key in env or {}}
    os.environ.update(env or {})
    # No __pycache__ beside the checkers: the folder is the image's.
    writes_bytecode = sys.dont_write_bytecode
    sys.dont_write_bytecode = True
    try:
        module_name = name.replace("-", "_")
        loader = importlib.machinery.SourceFileLoader(module_name, str(PAPER / name))
        spec = importlib.util.spec_from_loader(module_name, loader)
        module = importlib.util.module_from_spec(spec)
        loader.exec_module(module)
        return module
    finally:
        sys.dont_write_bytecode = writes_bytecode
        for key, value in saved.items():
            if value is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = value


def run(module, *args: str) -> tuple[int, str]:
    """Runs the checker's main as `NAME ARGS...`; returns (status, what it
    printed to standard output, stripped)."""
    argv = [module.__name__, *[str(a) for a in args]]
    out = io.StringIO()
    saved = sys.argv
    sys.argv = argv
    try:
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(io.StringIO()):
            try:
                takes_argv = module.main.__code__.co_argcount == 1
                code = module.main(argv) if takes_argv else module.main()
            except SystemExit as stop:
                code = stop.code
    finally:
        sys.argv = saved
    return code or 0, out.getvalue().strip()


def failing(checks: dict, path: Path) -> dict[str, str]:
    """Runs a lab's checks (id -> a function of the learner's file that gives
    the check's output) and returns the ones that don't say ok, with what
    each said instead."""
    out = {}
    for check, command in checks.items():
        said = command(path)
        if said != "ok":
            out[check] = said
    return out
