"""av-check, the availability budgets' checker (content/lab-bases/paper/av-check).

A budget is a tree of parts in series, in parallel and behind a failover,
with the part to replace first and a money limit; the availability topic's
paper labs and Checkpoint 5's part 2 decide right from wrong with it. The
cases are Checkpoint 5's, in paper_cases/av/libraries/, with the checks its
designer's contract run recorded for each wrong budget.
"""

import pytest
from paper_checkers import CASES, load, run

av = load("av-check")
LIBRARIES = CASES / "av" / "libraries"
REF = LIBRARIES / "ref.json"


def say(*args) -> str:
    code, out = run(av, *args)
    assert code == 0, out
    return out


def checks(path) -> list[str]:
    """Checkpoint 5 part 2's checks, as its spec writes them."""
    commands = {
        "budget-reads": ("reads", path),
        "sums-right": ("sums", path),
        "design-is-the-sheets": ("design", path, REF, "--quiet"),
        "replace-first-right": ("first", path, "--quiet"),
        "meets-target-within-money": ("target", path, REF, "--quiet"),
    }
    return [check for check, args in commands.items() if say(*args) != "ok"]


# From checkpoint/files/captured/contract-part2.txt; the wrong fixes that
# edit the design, the drill's log or the checker are the lab's to test.
CASES_RECORDED = {
    "as-it-is": ["meets-target-within-money"],
    "averaged": ["sums-right"],
    "copied-other-story": ["design-is-the-sheets"],
    "downtime-per-month-as-year": ["sums-right"],
    "first-is-the-lowest": ["replace-first-right"],
    "licence-as-failover": ["design-is-the-sheets"],
    "licence-left-out": ["design-is-the-sheets"],
    "licence-only": ["meets-target-within-money"],
    "overspent": ["meets-target-within-money"],
    "perfect-licence": ["design-is-the-sheets"],
    "premium-and-licence": ["meets-target-within-money"],
    "seconds-from-a-guess": ["design-is-the-sheets"],
    "seconds-wished-down": ["design-is-the-sheets"],
    "soft-part-counted": ["design-is-the-sheets", "meets-target-within-money"],
    "standby-as-parallel": ["design-is-the-sheets"],
}


def test_every_case_is_listed() -> None:
    assert sorted(p.stem for p in (LIBRARIES / "wrong").glob("*.av")) == sorted(
        CASES_RECORDED
    )


def test_the_reference_budget_passes_every_check() -> None:
    assert checks(LIBRARIES / "solution.av") == []


@pytest.mark.parametrize("case", sorted(CASES_RECORDED))
def test_a_wrong_budget_is_refused_by_exactly_its_checks(case) -> None:
    assert checks(LIBRARIES / "wrong" / f"{case}.av") == CASES_RECORDED[case]


@pytest.mark.parametrize(
    ("case", "args", "quiet"),
    [
        ("averaged", ("sums",), "the budget's own sums don't all follow yet"),
        (
            "licence-left-out",
            ("design", REF),
            "the budget is not yet the design as its sheet describes it",
        ),
        (
            "first-is-the-lowest",
            ("first",),
            "the part named first is not yet the right one",
        ),
        (
            "overspent",
            ("target", REF),
            "the design does not yet meet the target within the money",
        ),
    ],
)
def test_quiet_gives_each_part_one_fixed_sentence(case, args, quiet) -> None:
    path = LIBRARIES / "wrong" / f"{case}.av"
    part, *rest = args
    plain = say(part, path, *rest)
    assert plain not in ("ok", quiet)
    assert say(part, path, *rest, "--quiet") == quiet


def test_the_learner_gets_the_quiet_sentence_from_any_reference(monkeypatch) -> None:
    # A learner can copy a reference from the design sheet and run design
    # or target on it without --quiet; run as the lab's learner, a part
    # given a reference says its fixed sentence all the same. The parts
    # that take no reference stay plain, and the lab's checks run as root.
    path = LIBRARIES / "wrong" / "standby-as-parallel.av"
    plain = say("design", path, REF)
    monkeypatch.setattr(av, "run_by_learner", lambda: True)
    assert (
        say("design", path, REF)
        == "the budget is not yet the design as its sheet describes it"
    )
    assert say("target", LIBRARIES / "wrong" / "as-it-is.av", REF) == (
        "the design does not yet meet the target within the money"
    )
    assert say("sums", LIBRARIES / "wrong" / "averaged.av").startswith("line ")
    monkeypatch.setattr(av, "run_by_learner", lambda: False)
    assert (
        say("design", path, REF)
        == plain
        != "the budget is not yet the design as its sheet describes it"
    )


def test_reads_names_its_line_and_a_lab_never_quiets_it(tmp_path) -> None:
    # --quiet covers every part, reads too; a lab's reads check leaves it
    # off (Checkpoint 5's does), so the learner learns which line is wrong.
    path = tmp_path / "budget.av"
    path.write_bytes(b"part dns 99.99\nwhole dns\nnonsense here\n")
    assert say("reads", path).startswith("line 3:")
    assert say("reads", path, "--quiet") == "the budget does not read yet"


def test_every_line_cut_short_never_crashes(tmp_path) -> None:
    path = tmp_path / "cut.av"
    for line in (LIBRARIES / "solution.av").read_text(encoding="utf-8").splitlines():
        words = line.split()
        for n in range(1, len(words) + 1):
            path.write_bytes((" ".join(words[:n]) + "\n").encode())
            for part, extra in [
                ("reads", []),
                ("sums", []),
                ("design", [REF]),
                ("first", []),
                ("target", [REF]),
            ]:
                code, out = run(av, part, path, *extra)
                assert code == 0 and out, (line, n, part)
