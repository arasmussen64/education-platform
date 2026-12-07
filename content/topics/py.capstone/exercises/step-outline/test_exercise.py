from pathlib import Path

from checks import function, run

PROGRAM = (
    "hikelog: all checks passed\n"
    "Hikes: 5\n"
    "Problems: 4\n"
    "line 4: km must be a number above 0\n"
    "line 6: trail is missing\n"
    "line 8: date must look like 2026-03-07\n"
    "line 9: minutes must be a whole number above 0\n"
)


def row(date="2026-03-07", trail="Ridge Loop", km="8.4", minutes="150"):
    return {"date": date, "trail": trail, "km": km, "minutes": minutes}


def call(name, *args):
    """The function's result, or a failed test saying how it stopped."""
    try:
        return function(name)(*args)
    except AssertionError:
        raise
    except Exception as error:
        raise AssertionError(f"{name} stopped with {type(error).__name__}: {error}") from None


def problem_of(bad_row):
    """The message parse_hike raises for a row, or a failed test saying what it did instead."""
    try:
        got = function("parse_hike")(bad_row)
    except ValueError as error:
        return str(error)
    except Exception as error:
        raise AssertionError(
            f"parse_hike({bad_row!r}) stopped with {type(error).__name__}: {error}"
        ) from None
    raise AssertionError(f"parse_hike({bad_row!r}) returned {got!r} instead of raising ValueError")


def test_read_rows():
    """read_rows gives the rows as dictionaries of text, and [] when there's no such file."""
    Path("rr.csv").write_text(
        "date,trail,km,minutes\n2026-03-07,Ridge Loop,8.4,150\n", encoding="utf-8"
    )
    got = call("read_rows", "rr.csv")
    assert got == [row()], f"read_rows returned {got!r}"
    got = call("read_rows", "no-such-log.csv")
    assert got == [], f"read_rows returned {got!r} for a file that doesn't exist, not []"


def test_parse_hike():
    """parse_hike gives a hike for a good row and raises ValueError, with the right message, for a bad one."""
    got = call("parse_hike", row())
    want = {"date": "2026-03-07", "trail": "Ridge Loop", "km": 8.4, "minutes": 150}
    assert got == want, f"parse_hike returned {got!r}, not {want!r}"
    assert problem_of(row(date="26-05-09")) == "date must look like 2026-03-07"
    assert problem_of(row(trail="")) == "trail is missing"
    assert problem_of(row(km="far")) == "km must be a number above 0"
    assert problem_of(row(km="0")) == "km must be a number above 0"
    assert problem_of(row(minutes="90.5")) == "minutes must be a whole number above 0"
    assert problem_of(row(trail="", km="far")) == "trail is missing", (
        "a row with two things wrong reports the first in the spec's list"
    )


def test_good_hikes_and_problems():
    """good_hikes keeps the good rows as hikes; problems names each bad row by its line in the file; neither changes the rows."""
    rows = [row(km="far"), row(), row(), row(trail="")]
    got = call("good_hikes", rows)
    hike = {"date": "2026-03-07", "trail": "Ridge Loop", "km": 8.4, "minutes": 150}
    assert got == [hike, hike], f"good_hikes returned {got!r}"
    got = call("problems", rows)
    want = ["line 2: km must be a number above 0", "line 5: trail is missing"]
    assert got == want, f"problems returned {got!r}, not {want!r}"
    assert rows == [row(km="far"), row(), row(), row(trail="")], "the rows were changed"


def test_docstrings():
    """Every function has a docstring."""
    for name in ("read_rows", "parse_hike", "good_hikes", "problems", "main"):
        assert (function(name).__doc__ or "").strip() != "", f"{name} has no docstring"


def test_tests():
    """test_parse_hike has at least four asserts and passes."""
    source = Path("solution.py").read_text(encoding="utf-8")
    count = sum(1 for line in source.splitlines() if line.strip().startswith("assert "))
    assert count >= 4, f"test_parse_hike needs at least 4 asserts; the file has {count}"
    call("test_parse_hike")


def test_program():
    """Running the program prints the tests' message, the counts and the four problems."""
    got = run()
    assert got == PROGRAM, f"Your program printed:\n{got}"
