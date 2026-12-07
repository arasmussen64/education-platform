"""wrong/feedback.yaml (tools/wrong_feedback.py): what the page says when a
learner's Check fails the way a known-wrong solution's does."""

from pathlib import Path

import pytest
from content_fixture import make_valid_tree, write
from validate_content import run_harness, validate
from wrong_feedback import fingerprint, short_hash

EXERCISES = "content/topics/t.hello/exercises"
WRONG = 'print("Hello")\n'


@pytest.fixture
def tree(tmp_path: Path) -> Path:
    return make_valid_tree(tmp_path)


def how_it_fails(tree: Path, exercise: str, code: str) -> str:
    """The fingerprint of `code` checked against the exercise's tests."""
    tests = (tree / EXERCISES / exercise / "test_exercise.py").read_text("utf-8")
    return fingerprint(
        run_harness("check", {"solution.py": code, "test_exercise.py": tests})
    )


def feedback(tree: Path, text: str, exercise: str = "write-hello") -> list[str]:
    """The problems found once the exercise has a wrong solution and this
    feedback file."""
    write(tree, f"{EXERCISES}/{exercise}/wrong/no-bang.py", WRONG)
    write(tree, f"{EXERCISES}/{exercise}/wrong/feedback.yaml", text)
    return validate(tree).problems


def entry(name: str, why: str, code: str, quoted: bool = True) -> str:
    """One mistake's lines in feedback.yaml."""
    written = f'"{code}"' if quoted else code
    return f"{name}:\n  why: {why}\n  fingerprint: {written}\n"


STALE = "00000000000000"


# The same examples, with the same answers, are in
# web/src/python/fingerprint.test.ts: the two sums must agree.
@pytest.mark.parametrize(
    ("text", "code"),
    [
        ("", "0bdcb81aee8d83"),
        ("a", "1c2ba782c97901"),
        ("test_table\x1ffail\x1fExpected 5 3", "0ad43599fc1e30"),
        ("naïve × \U0001f642", "025c983bdfbb2b"),
    ],
)
def test_the_hash_is_the_one_the_app_works_out(text: str, code: str) -> None:
    assert short_hash(text) == code


def test_a_results_fingerprint_is_the_one_the_app_works_out() -> None:
    report = {
        "status": "ok",
        "message": "",
        "results": [
            {"name": "test_a", "outcome": "pass", "message": ""},
            {"name": "test_b", "outcome": "fail", "message": "Expected 3"},
        ],
    }
    assert fingerprint(report) == "056db85c3bc2cd"
    error = {"status": "error", "message": "SyntaxError: bad", "results": []}
    assert fingerprint(error) == "174cd03fa27c32"


def test_feedback_with_the_right_fingerprint_passes(tree: Path) -> None:
    code = how_it_fails(tree, "write-hello", WRONG)
    assert feedback(tree, entry("no-bang", "The mark is missing.", code)) == []


def test_a_stale_fingerprint_is_refused(tree: Path) -> None:
    found = feedback(tree, entry("no-bang", "The mark is missing.", STALE))
    assert len(found) == 1, found
    assert "now gives" in found[0]
    assert "run tools/wrong_feedback.py" in found[0]


def test_feedback_must_name_a_wrong_solution(tree: Path) -> None:
    found = feedback(tree, entry("no-such", "Something.", STALE))
    assert any("there's no failing wrong/no-such.py" in p for p in found), found


def test_two_mistakes_that_fail_the_same_way_cant_both_have_feedback(
    tree: Path,
) -> None:
    code = how_it_fails(tree, "write-hello", WRONG)
    write(tree, f"{EXERCISES}/write-hello/wrong/no-bang-either.py", WRONG)
    text = entry("no-bang", "One.", code) + entry("no-bang-either", "Two.", code)
    found = feedback(tree, text)
    assert any("fail in exactly the same way" in p for p in found), found


def test_a_why_is_kept_short(tree: Path) -> None:
    code = how_it_fails(tree, "write-hello", WRONG)
    found = feedback(tree, entry("no-bang", "word " * 61, code))
    assert any("keep it to 60" in p for p in found), found


def test_a_proof_cant_have_feedback(tree: Path) -> None:
    text = entry("no-bang", "The mark is missing.", STALE)
    found = feedback(tree, text, exercise="build-hello")
    assert any("only practice exercises have feedback" in p for p in found), found


def test_a_fingerprint_of_digits_must_be_in_quotes(tree: Path) -> None:
    # Unquoted, YAML reads it as a number, in Python and in the app.
    found = feedback(tree, entry("no-bang", "Something.", STALE, quoted=False))
    assert any("can't be read" in p for p in found), found
