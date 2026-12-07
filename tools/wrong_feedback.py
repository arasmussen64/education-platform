"""What to tell a learner whose code fails the way a known-wrong solution
does (docs/plans/top-tier, item 5).

Every exercise has known-wrong solutions in wrong/, each named for the
mistake it makes; until now only the validator read them. An exercise may
add wrong/feedback.yaml:

    simple-interest:
      why: That pays the rate on the starting amount only. ...
      fingerprint: "1a2b3c4d5e6f70"

`why` is shown when a learner's Check fails in exactly the way that wrong
solution's does. "Exactly" is the fingerprint: a short code worked out from
every test's name, whether it passed, and its message. The app works out
the same code from the learner's result (web/src/python/fingerprint.ts) and
looks for it here, so nothing about the wrong solutions themselves is sent
to the browser.

Run this file to write the fingerprints, after writing each `why`:

    python -m uv run python tools/wrong_feedback.py <topic id> [<topic id> ...]

The validator checks that every fingerprint is still what the wrong solution
gives, so a changed test can't leave a stale one behind.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

import yaml
from pydantic import BaseModel, ConfigDict, Field, RootModel

# A `why` is a sentence or two, like a mistake's in an estimate.
WHY_WORDS_MAX = 60

MASK = 0xFFFFFFFF


def imul(a: int, b: int) -> int:
    """32-bit multiplication that wraps round, as JavaScript's Math.imul."""
    return (a * b) & MASK


def short_hash(text: str) -> str:
    """A 14-digit code for a text: the "cyrb53" hash, which is short to
    write in both Python and JavaScript and gives the same answer in each.
    It isn't secret or tamper-proof and doesn't need to be: it only has to
    make two different results very unlikely to share a code."""
    h1 = 0xDEADBEEF
    h2 = 0x41C6CE57
    # JavaScript strings are UTF-16, so the text is read the same way here.
    data = text.encode("utf-16-le")
    for at in range(0, len(data), 2):
        unit = data[at] | (data[at + 1] << 8)
        h1 = imul(h1 ^ unit, 2654435761)
        h2 = imul(h2 ^ unit, 1597334677)
    h1 = imul(h1 ^ (h1 >> 16), 2246822507)
    h1 ^= imul(h2 ^ (h2 >> 13), 3266489909)
    h2 = imul(h2 ^ (h2 >> 16), 2246822507)
    h2 ^= imul(h1 ^ (h1 >> 13), 3266489909)
    return f"{(h2 & 0x1FFFFF) * 0x100000000 + h1:014x}"


def signature(report: dict[str, Any]) -> str:
    """A check's result as one text: each test's name, outcome and message.
    Two programs that fail in the same way give the same text."""
    if report["status"] != "ok":
        return f"error\x1f{report['message']}"
    return "\x1e".join(
        f"{result['name']}\x1f{result['outcome']}\x1f{result['message']}"
        for result in report["results"]
    )


def fingerprint(report: dict[str, Any]) -> str:
    return short_hash(signature(report))


class Entry(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    # What went wrong, said to the learner, without handing over the fix.
    why: str = Field(min_length=1)
    # Written by this tool; empty until it has run.
    fingerprint: str = ""


class Feedback(RootModel[dict[str, Entry]]):
    """wrong/feedback.yaml: an entry for some or all of the wrong solutions,
    by file name without ".py"."""


def load(path: Path) -> Feedback:
    return Feedback.model_validate(yaml.safe_load(path.read_text(encoding="utf-8")))


def write(path: Path, entries: dict[str, Entry]) -> None:
    lines: list[str] = []
    for name, entry in entries.items():
        lines.append(f"{name}:")
        # JSON's quoted text is also YAML's, and keeps the why on one line.
        lines.append(f"  why: {json.dumps(entry.why, ensure_ascii=False)}")
        # In quotes: a code that happens to be all digits (or like 12e5)
        # would otherwise be read back as a number.
        lines.append(f'  fingerprint: "{entry.fingerprint}"')
    path.write_bytes(("\n".join(lines) + "\n").encode("utf-8"))


def main(argv: list[str]) -> int:
    # Imported here: validate_content imports this module too.
    from validate_content import ROOT, RunFailed, run_harness

    if not argv:
        print(__doc__)
        return 1
    for topic in argv:
        files = sorted(
            (ROOT / "content" / "topics" / topic).glob(
                "exercises/*/wrong/feedback.yaml"
            )
        )
        if not files:
            print(f"{topic}: no wrong/feedback.yaml in any exercise")
        for path in files:
            exercise = path.parent.parent
            tests = (exercise / "test_exercise.py").read_text(encoding="utf-8")
            entries = dict(load(path).root)
            for name, entry in entries.items():
                wrong = path.parent / f"{name}.py"
                if not wrong.exists():
                    print(f"{path}: there's no {wrong.name}")
                    return 1
                try:
                    report = run_harness(
                        "check",
                        {
                            "solution.py": wrong.read_text(encoding="utf-8"),
                            "test_exercise.py": tests,
                        },
                    )
                except RunFailed as exc:
                    print(f"{wrong}: {exc}")
                    return 1
                entries[name] = entry.model_copy(
                    update={"fingerprint": fingerprint(report)}
                )
            write(path, entries)
            print(f"wrote {path.relative_to(ROOT).as_posix()}: {len(entries)}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
