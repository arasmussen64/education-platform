from pathlib import Path

from checks import function, run

# Hidden tests, in the shape of build-hike-log's: each checks one part,
# fails with an assert and never crashes.

DATE = "date must look like 2026-03-07"
PIECE = "piece is missing"
MINUTES = "minutes must be a whole number above 0"
TEMPO = "tempo must be a whole number from 40 to 200"

PROGRAM = (
    "practice: all checks passed\n"
    "Sessions: 3\n"
    "Minutes: 70\n"
    "Problems: 4\n"
    f"line 4: {MINUTES}\n"
    f"line 5: {TEMPO}\n"
    f"line 6: {DATE}\n"
    f"line 7: {PIECE}\n"
)


def row(date="2026-01-05", piece="Scales", minutes="15", tempo="80"):
    """A row as csv.DictReader gives it: every value is text."""
    return {"date": date, "piece": piece, "minutes": minutes, "tempo": tempo}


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
        "date,piece,minutes,tempo\n2026-01-05,Scales,15,80\n2026-01-09,,20,x\n", encoding="utf-8"
    )
    got = outcome(function("read_rows"), "rr.csv")
    assert got == (
        "returned",
        [row(), row(date="2026-01-09", piece="", minutes="20", tempo="x")],
    )


def test_no_file():
    """read_rows gives [] for a file name that doesn't exist."""
    assert outcome(function("read_rows"), "no-such-log.csv") == ("returned", [])


def test_parse_good():
    """parse_session turns a good row into a session with minutes 15 and tempo 80 as ints, and accepts tempo 40 and 200."""
    parse_session = function("parse_session")
    kind, session = outcome(parse_session, row())
    assert kind == "returned"
    assert session == {"date": "2026-01-05", "piece": "Scales", "minutes": 15, "tempo": 80}
    assert type(session["minutes"]) is int and type(session["tempo"]) is int
    for tempo in ("40", "200"):
        kind, session = outcome(parse_session, row(tempo=tempo))
        assert kind == "returned" and session["tempo"] == int(tempo), tempo


def test_parse_bad_numbers():
    """parse_session raises ValueError with the spec's message for minutes half an hour, 0, 12.5 and blank, and tempo 220, 201, 39, 0, fast and blank."""
    parse_session = function("parse_session")
    for minutes in ("half an hour", "0", "12.5", "-10", ""):
        assert outcome(parse_session, row(minutes=minutes)) == ("ValueError", MINUTES), minutes
    for tempo in ("220", "201", "39", "0", "fast", ""):
        assert outcome(parse_session, row(tempo=tempo)) == ("ValueError", TEMPO), tempo


def test_parse_bad_text():
    """parse_session raises ValueError with the spec's message for a blank piece and the dates 26-01-05, 2026/01/08, 2026-1-5, 2026-01/05 and blank."""
    parse_session = function("parse_session")
    assert outcome(parse_session, row(piece="")) == ("ValueError", PIECE)
    for date in ("26-01-05", "2026/01/08", "2026-1-5", "2026-01/05", ""):
        assert outcome(parse_session, row(date=date)) == ("ValueError", DATE), date


def test_first_problem():
    """A row with two things wrong reports the one the spec lists first: blank piece and minutes x; minutes x and tempo 0; a bad date and tempo 0."""
    parse_session = function("parse_session")
    assert outcome(parse_session, row(piece="", minutes="x")) == ("ValueError", PIECE)
    assert outcome(parse_session, row(minutes="x", tempo="0")) == ("ValueError", MINUTES)
    assert outcome(parse_session, row(date="soon", tempo="0")) == ("ValueError", DATE)


def test_good_sessions():
    """good_sessions gives the sessions of the good rows, in order, and [] when there are none."""
    good_sessions = function("good_sessions")
    rows = [row(tempo="x"), row(piece="Minuet in G", minutes="30", tempo="96"), row(piece=""), row()]
    assert outcome(good_sessions, rows) == (
        "returned",
        [
            {"date": "2026-01-05", "piece": "Minuet in G", "minutes": 30, "tempo": 96},
            {"date": "2026-01-05", "piece": "Scales", "minutes": 15, "tempo": 80},
        ],
    )
    assert outcome(good_sessions, [row(tempo="x"), row(piece="")]) == ("returned", [])
    assert outcome(good_sessions, []) == ("returned", [])


def test_problems():
    """problems gives one line of text per bad row, with the row's line number in the file, and [] when every row is good."""
    problems = function("problems")
    rows = [row(minutes="x"), row(), row(), row(piece=""), row(tempo="220")]
    assert outcome(problems, rows) == (
        "returned",
        [f"line 2: {MINUTES}", f"line 5: {PIECE}", f"line 6: {TEMPO}"],
    )
    assert outcome(problems, [row(), row()]) == ("returned", [])
    assert outcome(problems, []) == ("returned", [])


def test_total_minutes():
    """total_minutes adds up the minutes of sessions of 15, 30 and 25 minutes, and gives 0 for no sessions."""
    total_minutes = function("total_minutes")
    sessions = [
        {"date": "2026-01-05", "piece": "Scales", "minutes": 15, "tempo": 80},
        {"date": "2026-01-05", "piece": "Minuet in G", "minutes": 30, "tempo": 96},
        {"date": "2026-01-10", "piece": "Gymnopedie", "minutes": 25, "tempo": 66},
    ]
    assert outcome(total_minutes, sessions) == ("returned", 70)
    assert outcome(total_minutes, sessions[:1]) == ("returned", 15)
    assert outcome(total_minutes, []) == ("returned", 0)


def test_leaves_rows_alone():
    """No function changes the rows it's given: their values are still text afterwards."""
    rows = [row(), row(minutes="x"), row(piece="Minuet in G", minutes="30", tempo="96")]
    same = [row(), row(minutes="x"), row(piece="Minuet in G", minutes="30", tempo="96")]
    assert outcome(function("parse_session"), rows[0])[0] == "returned"
    assert rows == same
    assert outcome(function("good_sessions"), rows)[0] == "returned"
    assert rows == same
    assert outcome(function("problems"), rows)[0] == "returned"
    assert rows == same


def test_docstrings():
    """Every function the spec names has a docstring."""
    names = ("read_rows", "parse_session", "good_sessions", "problems", "total_minutes", "main")
    for name in names:
        assert (function(name).__doc__ or "").strip() != "", name


def test_tests():
    """test_parse_session has 4 or more asserts, passes, and fails when parse_session is swapped for one that gives every row the same session."""
    assert count_asserts() >= 4
    test = function("test_parse_session")
    assert outcome(test)[0] == "returned"
    import solution

    original = solution.parse_session
    solution.parse_session = lambda row: {"date": "x", "piece": "x", "minutes": 1, "tempo": 41}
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
    """Run directly, the file prints the tests' message, then the counts, the minutes and the four problem lines of the sample log."""
    assert run() == PROGRAM
