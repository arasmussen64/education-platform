from pathlib import Path

from checks import function, run

# Hidden tests, in the shape of build-hike-log's: each checks one part,
# fails with an assert and never crashes.

TITLE = "title is missing"
PAGES = "pages must be a whole number above 0"
MINUTES = "minutes must be a whole number from 1 to 300"
DATE = "date must look like 2026-03-07"

PROGRAM = (
    "readlog: all checks passed\n"
    "Sessions: 4\n"
    "Problems: 3\n"
    f"row 2: {PAGES}\n"
    f"row 5: {TITLE}\n"
    f"row 6: {MINUTES}\n"
)


def row(date="2026-02-01", title="Dune", pages="42", minutes="60"):
    """A row as csv.DictReader gives it: every value is text."""
    return {"date": date, "title": title, "pages": pages, "minutes": minutes}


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
        "date,title,pages,minutes\n2026-02-01,Dune,42,60\n2026-02-06,,20,x\n", encoding="utf-8"
    )
    got = outcome(function("read_rows"), "rr.csv")
    assert got == (
        "returned",
        [row(), row(date="2026-02-06", title="", pages="20", minutes="x")],
    )


def test_no_file():
    """read_rows gives [] for a file name that doesn't exist."""
    assert outcome(function("read_rows"), "no-such-log.csv") == ("returned", [])


def test_parse_good():
    """parse_session turns a good row into a session with pages 42 and minutes 60 as ints, and accepts minutes 1 and 300."""
    parse_session = function("parse_session")
    kind, session = outcome(parse_session, row())
    assert kind == "returned"
    assert session == {"date": "2026-02-01", "title": "Dune", "pages": 42, "minutes": 60}
    assert type(session["pages"]) is int and type(session["minutes"]) is int
    for minutes in ("1", "300"):
        kind, session = outcome(parse_session, row(minutes=minutes))
        assert kind == "returned" and session["minutes"] == int(minutes), minutes


def test_parse_bad_numbers():
    """parse_session raises ValueError with the spec's message for pages a few, 0, 12.5 and blank, and minutes 720, 301, 0, soon and blank."""
    parse_session = function("parse_session")
    for pages in ("a few", "0", "12.5", "-4", ""):
        assert outcome(parse_session, row(pages=pages)) == ("ValueError", PAGES), pages
    for minutes in ("720", "301", "0", "-5", "soon", ""):
        assert outcome(parse_session, row(minutes=minutes)) == ("ValueError", MINUTES), minutes


def test_parse_bad_text():
    """parse_session raises ValueError with the spec's message for a blank title and the dates 26-02-01, 2026/02/01, 2026-2-1, 2026-02/01 and blank."""
    parse_session = function("parse_session")
    assert outcome(parse_session, row(title="")) == ("ValueError", TITLE)
    for date in ("26-02-01", "2026/02/01", "2026-2-1", "2026-02/01", ""):
        assert outcome(parse_session, row(date=date)) == ("ValueError", DATE), date


def test_first_problem():
    """A row with two things wrong reports the one the spec lists first: blank title and pages x; pages x and a bad date; minutes 0 and a bad date."""
    parse_session = function("parse_session")
    assert outcome(parse_session, row(title="", pages="x")) == ("ValueError", TITLE)
    assert outcome(parse_session, row(pages="x", date="soon")) == ("ValueError", PAGES)
    assert outcome(parse_session, row(minutes="0", date="soon")) == ("ValueError", MINUTES)


def test_good_sessions():
    """good_sessions gives the sessions of the good rows, in order, and [] when there are none."""
    good_sessions = function("good_sessions")
    rows = [row(pages="x"), row(title="Emma", pages="30", minutes="45"), row(title=""), row()]
    assert outcome(good_sessions, rows) == (
        "returned",
        [
            {"date": "2026-02-01", "title": "Emma", "pages": 30, "minutes": 45},
            {"date": "2026-02-01", "title": "Dune", "pages": 42, "minutes": 60},
        ],
    )
    assert outcome(good_sessions, [row(pages="x"), row(title="")]) == ("returned", [])
    assert outcome(good_sessions, []) == ("returned", [])


def test_problems():
    """problems gives one line of text per bad row, numbered the way the spec numbers rows, and [] when every row is good."""
    problems = function("problems")
    rows = [row(pages="x"), row(), row(), row(title=""), row(minutes="720")]
    assert outcome(problems, rows) == (
        "returned",
        [f"row 1: {PAGES}", f"row 4: {TITLE}", f"row 5: {MINUTES}"],
    )
    assert outcome(problems, [row(), row()]) == ("returned", [])
    assert outcome(problems, []) == ("returned", [])


def test_leaves_rows_alone():
    """No function changes the rows it's given: their values are still text afterwards."""
    rows = [row(), row(pages="x"), row(title="Emma", pages="30", minutes="45")]
    same = [row(), row(pages="x"), row(title="Emma", pages="30", minutes="45")]
    assert outcome(function("parse_session"), rows[0])[0] == "returned"
    assert rows == same
    assert outcome(function("good_sessions"), rows)[0] == "returned"
    assert rows == same
    assert outcome(function("problems"), rows)[0] == "returned"
    assert rows == same


def test_docstrings():
    """Every function the spec names has a docstring."""
    for name in ("read_rows", "parse_session", "good_sessions", "problems", "main"):
        assert (function(name).__doc__ or "").strip() != "", name


def test_tests():
    """test_parse_session has 4 or more asserts, passes, and fails when parse_session is swapped for one that gives every row the same session."""
    assert count_asserts() >= 4
    test = function("test_parse_session")
    assert outcome(test)[0] == "returned"
    import solution

    original = solution.parse_session
    solution.parse_session = lambda row: {"date": "x", "title": "x", "pages": 1, "minutes": 1}
    caught = False
    try:
        test()
    except AssertionError:
        caught = True
    except Exception:
        # A test that crashes on a wrong answer has noticed it too.
        caught = True
    finally:
        solution.parse_session = original
    assert caught


def test_program():
    """Run directly, the file prints the tests' message, then the counts and the three problem lines of the sample log."""
    assert run() == PROGRAM
