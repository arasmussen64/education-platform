from pathlib import Path

from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call that may raise goes through outcome().

DATE = "date must look like 2026-03-07"
TRAIL = "trail is missing"
KM = "km must be a number above 0"
MINUTES = "minutes must be a whole number above 0"

PROGRAM = (
    "hikelog: all checks passed\n"
    "Hikes: 5\n"
    "Problems: 4\n"
    f"line 4: {KM}\n"
    f"line 6: {TRAIL}\n"
    f"line 8: {DATE}\n"
    f"line 9: {MINUTES}\n"
)


def row(date="2026-03-07", trail="Ridge Loop", km="8.4", minutes="150"):
    """A row as csv.DictReader gives it: every value is text."""
    return {"date": date, "trail": trail, "km": km, "minutes": minutes}


def outcome(call, *args):
    """What a call did: ("returned", value), ("ValueError", message) or ("crashed", name)."""
    try:
        return ("returned", call(*args))
    except ValueError as error:
        return ("ValueError", str(error))
    except Exception as error:
        return ("crashed", type(error).__name__)


def count_asserts():
    source = Path("solution.py").read_text(encoding="utf-8")
    return sum(1 for line in source.splitlines() if line.strip().startswith("assert "))


def test_read_rows():
    """read_rows gives one dictionary per row of a file, with the header as keys and every value text."""
    Path("rr.csv").write_text(
        "date,trail,km,minutes\n2026-03-07,Ridge Loop,8.4,150\n2026-04-25,,6.0,x\n",
        encoding="utf-8",
    )
    got = outcome(function("read_rows"), "rr.csv")
    assert got == (
        "returned",
        [row(), row(date="2026-04-25", trail="", km="6.0", minutes="x")],
    )


def test_no_file():
    """read_rows gives [] for a file name that doesn't exist."""
    assert outcome(function("read_rows"), "no-such-log.csv") == ("returned", [])


def test_parse_good():
    """parse_hike turns a good row into a hike: km 8.4 and 12.0 as floats, minutes 150 as an int."""
    parse_hike = function("parse_hike")
    kind, hike = outcome(parse_hike, row())
    assert kind == "returned"
    assert hike == {"date": "2026-03-07", "trail": "Ridge Loop", "km": 8.4, "minutes": 150}
    assert type(hike["km"]) is float and type(hike["minutes"]) is int
    kind, hike = outcome(parse_hike, row(km="12", minutes="1"))
    assert kind == "returned"
    assert hike["km"] == 12.0 and type(hike["km"]) is float
    assert hike["minutes"] == 1


def test_parse_bad_numbers():
    """parse_hike raises ValueError with the spec's message for km far, 0, -3 and blank, and minutes 2h20, 90.5, 0 and blank."""
    parse_hike = function("parse_hike")
    for km in ("far", "0", "-3", ""):
        assert outcome(parse_hike, row(km=km)) == ("ValueError", KM), km
    for minutes in ("2h20", "90.5", "0", ""):
        assert outcome(parse_hike, row(minutes=minutes)) == ("ValueError", MINUTES), minutes


def test_parse_bad_text():
    """parse_hike raises ValueError with the spec's message for a blank trail and the dates 26-05-09, 2026/03/07, 2026-3-7, 2026-03/07 and blank."""
    parse_hike = function("parse_hike")
    assert outcome(parse_hike, row(trail="")) == ("ValueError", TRAIL)
    for date in ("26-05-09", "2026/03/07", "2026-3-7", "2026-03/07", ""):
        assert outcome(parse_hike, row(date=date)) == ("ValueError", DATE), date


def test_first_problem():
    """A row with two things wrong reports the one the spec lists first: blank trail and km far; km far and minutes x."""
    parse_hike = function("parse_hike")
    assert outcome(parse_hike, row(trail="", km="far")) == ("ValueError", TRAIL)
    assert outcome(parse_hike, row(km="far", minutes="x")) == ("ValueError", KM)
    assert outcome(parse_hike, row(date="soon", minutes="x")) == ("ValueError", DATE)


def test_good_hikes():
    """good_hikes gives the hikes of the good rows, in order, and [] when there are none."""
    good_hikes = function("good_hikes")
    rows = [row(km="far"), row(trail="Lake Shore", km="5.5", minutes="80"), row(trail=""), row()]
    assert outcome(good_hikes, rows) == (
        "returned",
        [
            {"date": "2026-03-07", "trail": "Lake Shore", "km": 5.5, "minutes": 80},
            {"date": "2026-03-07", "trail": "Ridge Loop", "km": 8.4, "minutes": 150},
        ],
    )
    assert outcome(good_hikes, [row(km="far"), row(trail="")]) == ("returned", [])
    assert outcome(good_hikes, []) == ("returned", [])


def test_problems():
    """problems gives one line of text per bad row, with the row's line number in the file, and [] when every row is good."""
    problems = function("problems")
    rows = [row(km="far"), row(), row(), row(trail=""), row(minutes="2h20")]
    assert outcome(problems, rows) == (
        "returned",
        [f"line 2: {KM}", f"line 5: {TRAIL}", f"line 6: {MINUTES}"],
    )
    assert outcome(problems, [row(), row()]) == ("returned", [])
    assert outcome(problems, []) == ("returned", [])


def test_leaves_rows_alone():
    """No function changes the rows it's given: their values are still text afterwards."""
    rows = [row(), row(km="far"), row(trail="Lake Shore", km="5.5", minutes="80")]
    same = [row(), row(km="far"), row(trail="Lake Shore", km="5.5", minutes="80")]
    assert outcome(function("parse_hike"), rows[0])[0] == "returned"
    assert rows == same
    assert outcome(function("good_hikes"), rows)[0] == "returned"
    assert rows == same
    assert outcome(function("problems"), rows)[0] == "returned"
    assert rows == same


def test_docstrings():
    """Every function the spec names has a docstring."""
    for name in ("read_rows", "parse_hike", "good_hikes", "problems", "main"):
        assert (function(name).__doc__ or "").strip() != "", name


def test_tests():
    """test_parse_hike has 4 or more asserts, passes, and fails when parse_hike is swapped for one that gives every row the same hike."""
    assert count_asserts() >= 4
    test = function("test_parse_hike")
    assert outcome(test)[0] == "returned"
    import solution

    original = solution.parse_hike
    solution.parse_hike = lambda row: {"date": "x", "trail": "x", "km": 1.0, "minutes": 1}
    caught = False
    try:
        test()
    except AssertionError:
        caught = True
    except Exception:
        # A test that crashes on a wrong answer has noticed it too.
        caught = True
    finally:
        solution.parse_hike = original
    assert caught


def test_program():
    """Run directly, the file prints the tests' message, then the counts and the four problem lines of the sample log."""
    assert run() == PROGRAM
