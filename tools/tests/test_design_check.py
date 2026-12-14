"""design-check, the design reviews' checker (content/lab-bases/paper/design-check).

Module 5's review labs (fallacies, partitioning, failure and the rest) and
Checkpoint 5's part 3 decide right from wrong with it. Its words are always
the lab's: a words file and, for a lab that asks for cures, a cures file.
The cases are the designers' own, in paper_cases/design/: the fallacies
brief's sixteen reviews, with the verdicts its fal-check gave (the words
now come from a file and the sentences say "flaw"), and Checkpoint 5's
twenty-one, with the checks its contract run recorded for each.
"""

import pytest
from paper_checkers import CASES, PAPER, load, run

DESIGN = CASES / "design"


def checker(folder):
    env = {"DESIGN_CHECK_WORDS": str(folder / "words")}
    if (folder / "cures").exists():
        env["DESIGN_CHECK_CURES"] = str(folder / "cures")
    return load("design-check", env)


# --- The fallacies brief's reviews: every part, plain ---------------------------

FALLACIES = DESIGN / "fallacies"
fal = checker(FALLACIES)
PARTS = ["reads", "complete", "covered", "found", "sound", "sums"]
NOT_READ = 'the review doesn\'t read yet: "design-check reads" on it says where'
EMPTY = "the review is empty"
TWO = "an element has more than one verdict: choose one for each"
NOT_FOUND = "an element that has a flaw is not a finding yet"
NO_SUM = "a number the design asks for is not in the review"
WRONG_SUM = "a sum is not the number the design's figures give"

FALLACY_CASES = {
    "reference": {},
    "w-accuse-everything": {
        "sound": "the review accuses an element that the design gets right"
    },
    "w-all-sound": {"found": NOT_FOUND, "sums": NO_SUM},
    "w-element-left-out": {"covered": "an element of the design has no verdict yet"},
    "w-empty": dict.fromkeys(PARTS, EMPTY),
    "w-extra-element": {
        "covered": "the review has a verdict for an element the design does not have"
    },
    "w-gap": {
        "reads": "line 9: this line still has a gap",
        **dict.fromkeys(PARTS[1:], NOT_READ),
    },
    "w-lists-all": dict.fromkeys(PARTS[1:], TWO),
    "w-missed-one": {"found": NOT_FOUND},
    "w-no-sums": {"sums": NO_SUM},
    "w-short-reason": {
        "reads": "line 18: the reason after because is at least 6 words",
        **dict.fromkeys(PARTS[1:], NOT_READ),
    },
    "w-sum-one-dock": {"sums": WRONG_SUM},
    "w-sum-payload-only": {"sums": WRONG_SUM},
    "w-sum-serial-only": {"sums": WRONG_SUM},
    "w-sum-wrong-unit": {"sums": "a sum is in a unit the design did not ask for"},
    "w-wrong-fallacy": {"found": "a finding names a flaw its element does not have"},
}


def test_every_fallacies_case_is_listed() -> None:
    assert sorted(p.stem for p in (FALLACIES / "cases").glob("*.fal")) == sorted(
        FALLACY_CASES
    )


@pytest.mark.parametrize("case", sorted(FALLACY_CASES))
def test_a_fallacies_review_fails_exactly_its_parts_with_its_sentence(case) -> None:
    path = FALLACIES / "cases" / f"{case}.fal"
    said = {}
    for part in PARTS:
        code, out = run(fal, part, path, FALLACIES / "ref.json")
        assert code == 0
        if out != "ok":
            said[part] = out
    assert said == FALLACY_CASES[case]


def test_without_a_reference_only_the_lab_holds_the_answers() -> None:
    code, out = run(fal, "found", FALLACIES / "cases" / "reference.fal")
    assert (code, out) == (
        0,
        "only the lab's checks hold this design's answers: run the lab's check",
    )


def test_a_wrong_reference_is_the_labs_fault(tmp_path) -> None:
    ref = tmp_path / "ref.json"
    ref.write_bytes(b'{"elements": 3, "rests": {"E9": ["cost"]}}')
    code, out = run(fal, "found", FALLACIES / "cases" / "reference.fal", ref)
    assert code == 2
    assert out == (
        "the lab's reference is wrong, which is not your doing:"
        " rests names E9, which the design does not have"
    )


def test_every_line_cut_short_never_crashes(tmp_path) -> None:
    path = tmp_path / "cut.fal"
    text = (FALLACIES / "cases" / "reference.fal").read_text(encoding="utf-8")
    for line in text.splitlines():
        words = line.split()
        for n in range(1, len(words) + 1):
            path.write_bytes((" ".join(words[:n]) + "\n").encode())
            for part in PARTS:
                code, out = run(fal, part, path, FALLACIES / "ref.json")
                assert code == 0 and out, (line, n, part)


# --- Checkpoint 5 part 3 (the holds design): the checkpoint's own checks -------

HOLDS = DESIGN / "holds"
holds = checker(HOLDS)
REF = HOLDS / "ref.json"
# The checkpoint's checks, one a flaw, in an order that is not the design's.
FLAWS = {"flaw-a": "E5", "flaw-b": "E7", "flaw-c": "E3", "flaw-d": "E6"}


def say(*args) -> str:
    code, out = run(holds, *args)
    assert code == 0, out
    return out


def first_not_ok(*runs) -> str:
    for args in runs:
        out = say(*args)
        if out != "ok":
            return out
    return "ok"


def holds_checks(path) -> list[str]:
    checks = {
        "review-reads": lambda: say("reads", path),
        "one-verdict-each": lambda: say("complete", path),
        "every-element-judged": lambda: say("covered", path, REF),
    }
    for check, element in FLAWS.items():
        checks[check] = lambda element=element: first_not_ok(
            *[
                (part, path, REF, "--only", element, "--quiet")
                for part in ("found", "sums", "cures")
            ]
        )
    checks["sound-not-accused"] = lambda: say("sound", path, REF)
    checks["nothing-extra"] = lambda: first_not_ok(
        ("sums", path, REF), ("cures", path, REF)
    )
    return [check for check, command in checks.items() if command() != "ok"]


EVERY_FLAW = list(FLAWS)
EVERYTHING = [
    "review-reads",
    "one-verdict-each",
    "every-element-judged",
    *EVERY_FLAW,
    "sound-not-accused",
    "nothing-extra",
]
# From the checkpoint designer's contract run (checkpoint/files/captured/
# contract-part3.txt); the two wrong fixes that edit a file are the lab's.
HOLDS_CASES = {
    "accuse-everything": ["sound-not-accused"],
    "all-sound": [*EVERY_FLAW, "nothing-extra"],
    "app-retries-accused": ["sound-not-accused"],
    "availability-as-the-sum": ["flaw-d", "nothing-extra"],
    "backoff-for-the-storm": ["flaw-a", "nothing-extra"],
    "backups-for-the-sessions": ["flaw-d", "nothing-extra"],
    "copied-other-story": EVERYTHING,
    "element-left-out": ["every-element-judged"],
    "hidden-spof-missed": ["flaw-b", "nothing-extra"],
    "hot-key-as-single-point": ["flaw-c"],
    "hot-share-against-the-limit": ["flaw-c", "nothing-extra"],
    "member-key-accused": ["sound-not-accused"],
    "more-nodes-for-the-hot-key": ["flaw-c", "nothing-extra"],
    "one-zone-for-the-lock": ["flaw-b", "nothing-extra"],
    "retries-added-not-multiplied": ["flaw-a", "nothing-extra"],
    "second-zone-for-the-lock": ["flaw-b", "nothing-extra"],
    "stale-copy-accused": ["sound-not-accused"],
    "two-cures-each": ["one-verdict-each", *EVERY_FLAW, "nothing-extra"],
    "two-verdicts": [
        "one-verdict-each",
        "every-element-judged",
        *EVERY_FLAW,
        "sound-not-accused",
        "nothing-extra",
    ],
    "word-not-in-list": EVERYTHING,
}


def test_every_holds_case_is_listed() -> None:
    assert sorted(p.stem for p in (HOLDS / "wrong").glob("*.rev")) == sorted(
        HOLDS_CASES
    )


def test_the_holds_reference_review_passes_every_check() -> None:
    assert holds_checks(HOLDS / "solution.rev") == []


@pytest.mark.parametrize("case", sorted(HOLDS_CASES))
def test_a_holds_review_is_refused_by_exactly_its_checks(case) -> None:
    assert holds_checks(HOLDS / "wrong" / f"{case}.rev") == HOLDS_CASES[case]


# --- --quiet (the plan's section 3.3) ----------------------------------------------

QUIET = "not yet: the word, the number or the cure"


@pytest.mark.parametrize(
    ("case", "part", "element", "plain"),
    [
        (
            "hot-key-as-single-point",
            "found",
            "E3",
            "a finding names a flaw its element does not have",
        ),
        (
            "retries-added-not-multiplied",
            "sums",
            "E5",
            "a sum is not the number the design's figures give",
        ),
        (
            "backoff-for-the-storm",
            "cures",
            "E5",
            "a cure does not answer the flaw it is written for",
        ),
    ],
)
def test_quiet_says_one_sentence_for_the_word_the_number_and_the_cure(
    case, part, element, plain
) -> None:
    # Told "a cure does not answer the flaw", a learner knows the word and
    # the number are right and can try the cures in turn (the critic's find).
    path = HOLDS / "wrong" / f"{case}.rev"
    assert say(part, path, REF, "--only", element) == plain
    assert say(part, path, REF, "--only", element, "--quiet") == QUIET
    assert say(part, HOLDS / "solution.rev", REF, "--only", element, "--quiet") == "ok"


def test_quiet_leaves_the_learners_own_parts_plain() -> None:
    # reads and complete are the learner's self-checks: they still say what.
    path = HOLDS / "wrong" / "two-cures-each.rev"
    assert say("complete", path, "--quiet") == say("complete", path) != QUIET
    path = HOLDS / "wrong" / "word-not-in-list.rev"
    assert say("reads", path, "--quiet") == say("reads", path)
    assert say("reads", path).startswith("line ")


# --- The words are the lab's, never the program's ----------------------------------


def test_with_no_words_file_every_part_stops_with_status_2(tmp_path) -> None:
    lost = load("design-check", {"DESIGN_CHECK_WORDS": str(tmp_path / "none")})
    for part in PARTS:
        code, out = run(
            lost, part, FALLACIES / "cases" / "reference.fal", FALLACIES / "ref.json"
        )
        assert code == 2
        assert out.startswith("the lab has no words file")
        assert out.endswith("which is not your doing")


def test_a_words_file_may_carry_comments(tmp_path) -> None:
    words = tmp_path / "words"
    words.write_bytes(
        b"# The eight fallacies of distributed computing, one word each.\n"
        + (FALLACIES / "words")
        .read_bytes()
        .replace(b"cost\n", b"cost  # transport cost is zero\n")
    )
    commented = load("design-check", {"DESIGN_CHECK_WORDS": str(words)})
    assert commented.FALLACIES == fal.FALLACIES
    code, out = run(
        commented,
        "found",
        FALLACIES / "cases" / "reference.fal",
        FALLACIES / "ref.json",
    )
    assert (code, out) == (0, "ok")


def test_no_word_is_built_in() -> None:
    source = (PAPER / "design-check").read_text(encoding="utf-8")
    for word in fal.FALLACIES + holds.FALLACIES:
        assert f'"{word}"' not in source, word
