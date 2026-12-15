"""clock-check, the event diagrams' checker (content/lab-bases/paper/clock-check).

The time topic's paper lab gives three machines' logs of a flash sale; the
learner draws the events, stamps each with its Lamport time and its vector,
says which pairs of price changes are ordered and which concurrent, and
names the write last-write-wins keeps and the one that came after all the
others. The cases are the time brief's, in paper_cases/clock/kettle/, each
wrong diagram with the checks its contract run recorded.
"""

import pytest
from paper_checkers import CASES, load, run

clock = load("clock-check")
KETTLE = CASES / "clock" / "kettle"
REF = KETTLE / "ref.json"
PARTS = ["same", "lamport", "vector", "pairs", "winners"]


def say(*args) -> str:
    code, out = run(clock, *args)
    assert code == 0, out
    return out


def checks(path) -> dict[str, str]:
    """The lab's checks: reads plain, the rest with the reference, --quiet."""
    said = {"reads": say("reads", path)}
    for part in PARTS:
        said[part] = say(part, path, REF, "--quiet")
    return {check: out for check, out in said.items() if out != "ok"}


NOT_READ = "the file does not read yet: run clock-check reads on it"
SAME = "the diagram is not yet the one the logs describe"
LAMPORT = "a Lamport time does not yet follow from the rules"
VECTOR = "a vector does not yet follow from the rules"
PAIRS = "a pair is missing, stated twice or not yet right"
WINNERS = "a winner is missing or not yet right"
WRONG_DIAGRAM = {
    "same": SAME,
    "lamport": LAMPORT,
    "vector": VECTOR,
    "pairs": PAIRS,
    "winners": WINNERS,
}

# From time/prototypes/build-kettle/contract-run.txt.
RECORDED = {
    "all-concurrent": {"pairs": PAIRS},
    "diagram-simplified": WRONG_DIAGRAM,
    "gap-left": {"reads": "line 11 still has a gap", **dict.fromkeys(PARTS, NOT_READ)},
    "lamport-ignores-message": {"lamport": LAMPORT},
    "lamport-max-no-tick": {"lamport": LAMPORT},
    "pair-missing": {"pairs": PAIRS},
    "pairs-by-lamport-numbers": {"pairs": PAIRS},
    "pairs-by-wall-clock": {"pairs": PAIRS},
    "send-recv-swapped": WRONG_DIAGRAM,
    "stamps-only": {"pairs": PAIRS, "winners": WINNERS},
    "vector-merge-no-tick": {"vector": VECTOR},
    "vector-no-merge": {"vector": VECTOR},
    "winner-is-the-latest-time": {"winners": WINNERS},
    "winners-swapped": {"winners": WINNERS},
}


def test_every_case_is_listed() -> None:
    assert sorted(p.stem for p in (KETTLE / "wrong").glob("*.txt")) == sorted(RECORDED)


def test_the_reference_diagram_passes_every_check() -> None:
    assert checks(KETTLE / "solution.txt") == {}


@pytest.mark.parametrize("case", sorted(RECORDED))
def test_a_wrong_diagram_fails_exactly_its_checks_with_its_sentence(case) -> None:
    assert checks(KETTLE / "wrong" / f"{case}.txt") == RECORDED[case]


def test_without_quiet_a_part_names_the_event() -> None:
    path = KETTLE / "wrong" / "lamport-max-no-tick.txt"
    assert say("lamport", path, REF) == (
        "event n2: its Lamport time does not follow from the event before it"
        " on nyc and the message it receives"
    )


def test_a_part_that_needs_the_reference_says_so_without_one() -> None:
    out = say("pairs", KETTLE / "solution.txt")
    assert out.startswith("only the lab's checks hold this diagram's answers")


def test_every_line_cut_short_never_crashes(tmp_path) -> None:
    path = tmp_path / "cut.txt"
    for line in (KETTLE / "solution.txt").read_text(encoding="utf-8").splitlines():
        words = line.split()
        for n in range(1, len(words) + 1):
            path.write_bytes((" ".join(words[:n]) + "\n").encode())
            for part in ["reads", *PARTS]:
                code, out = run(clock, part, path, REF)
                assert code == 0 and out, (line, n, part)


def test_the_learner_gets_the_quiet_sentence_from_any_reference(monkeypatch) -> None:
    # A learner can write a REF of their own (its shape is in --help) and run
    # a part on it without --quiet; run as the lab's learner, a part given a
    # REF says its fixed sentence all the same (the time topic's cold review,
    # 2026-12-15). reads takes no REF and stays plain; the lab's checks run
    # as root, so nothing changes for them.
    path = KETTLE / "wrong" / "lamport-ignores-message.txt"
    plain = say("lamport", path, REF)
    assert plain != LAMPORT
    monkeypatch.setattr(clock, "run_by_learner", lambda: True)
    assert say("lamport", path, REF) == LAMPORT
    assert say("reads", KETTLE / "wrong" / "gap-left.txt") == "line 11 still has a gap"
    monkeypatch.setattr(clock, "run_by_learner", lambda: False)
    assert say("lamport", path, REF) == plain
