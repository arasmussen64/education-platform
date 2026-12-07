from pathlib import Path

from checks import function, run

# Hidden tests, in the shape of build-season-report's: each checks one part,
# fails with an assert and never crashes.

REPORT = [
    "Sessions: 7",
    "Pages: 291",
    "Longest sitting: 80 min on Dune, 2026-02-05",
    "",
    "By month",
    "2026-04 | 51 pages | ===",
    "2026-03 | 85 pages | ====",
    "2026-02 | 155 pages | =======",
    "",
    "By book",
    "Dune: 3 sittings, 157 pages, best speed 48.0 pages/hour",
    "Emma: 3 sittings, 109 pages, best speed 51.0 pages/hour",
    "Walden: 1 sitting, 25 pages, best speed 30.0 pages/hour",
]

WINTER_REPORT = [
    "Sessions: 5",
    "Pages: 266",
    "Longest sitting: 150 min on Kim, 2026-01-11",
    "",
    "By month",
    "2026-01 | 175 pages | =======",
    "2025-12 | 73 pages | ===",
    "2025-11 | 18 pages | =",
    "",
    "By book",
    "Ivanhoe: 2 sittings, 108 pages, best speed 50.0 pages/hour",
    "Kim: 1 sitting, 100 pages, best speed 40.0 pages/hour",
    "Persuasion: 2 sittings, 58 pages, best speed 48.0 pages/hour",
]


def session(date, title, pages, minutes):
    return {"date": date, "title": title, "pages": pages, "minutes": minutes}


def sample():
    """A fresh copy of the prompt's sample log."""
    return [
        session("2026-02-01", "Dune", 42, 60),
        session("2026-02-03", "Emma", 30, 45),
        session("2026-02-05", "Dune", 55, 80),
        session("2026-02-09", "Emma", 28, 40),
        session("2026-03-02", "Dune", 60, 75),
        session("2026-03-10", "Walden", 25, 50),
        session("2026-04-01", "Emma", 51, 60),
    ]


def winter():
    """A second log: other books, two years, and not typed in date order."""
    return [
        session("2025-12-20", "Persuasion", 40, 50),
        session("2026-01-04", "Ivanhoe", 75, 90),
        session("2025-11-30", "Persuasion", 18, 30),
        session("2026-01-11", "Kim", 100, 150),
        session("2025-12-28", "Ivanhoe", 33, 45),
    ]


def call(name, *args):
    """The learner's function's result, or a failed assert if it stops with an error."""
    f = function(name)
    try:
        return f(*args)
    except Exception as error:
        raise AssertionError(f"{name} stopped with {type(error).__name__}") from None


def tidy(lines):
    """The lines without spaces at their ends."""
    assert isinstance(lines, list), "expected a list of lines"
    for line in lines:
        assert isinstance(line, str), "every line must be text"
    return [line.rstrip() for line in lines]


def test_pages_by_month():
    """pages_by_month totals the sample log's pages as 51, 85 and 155 for 2026-04, 2026-03 and 2026-02, and gives {} for no sessions."""
    got = call("pages_by_month", sample())
    assert got == {"2026-04": 51, "2026-03": 85, "2026-02": 155}
    assert list(got) == ["2026-04", "2026-03", "2026-02"]
    assert call("pages_by_month", []) == {}


def test_months_in_order():
    """pages_by_month puts the months in the spec's order for a log typed in as December 2025, January 2026, November 2025, January 2026, December 2025."""
    got = call("pages_by_month", winter())
    assert got == {"2026-01": 175, "2025-12": 73, "2025-11": 18}
    assert list(got) == ["2026-01", "2025-12", "2025-11"]


def test_bar():
    """bar gives ======= for 155, ==== for 85, == for 26 and for 50, = for 25 and for 1, and an empty string for 0."""
    assert call("bar", 155) == "======="
    assert call("bar", 85) == "===="
    assert call("bar", 26) == "=="
    assert call("bar", 50) == "=="
    assert call("bar", 25) == "="
    assert call("bar", 1) == "="
    assert call("bar", 0) == ""


def test_month_lines():
    """month_lines gives the sample log's three month lines, and the right lines for months of 25, 26 and 1 pages."""
    assert tidy(call("month_lines", sample())) == REPORT[5:8]
    log = [
        session("2026-01-17", "b", 25, 60),
        session("2026-02-18", "a", 26, 30),
        session("2026-03-19", "b", 1, 40),
    ]
    assert tidy(call("month_lines", log)) == [
        "2026-03 | 1 pages | =",
        "2026-02 | 26 pages | ==",
        "2026-01 | 25 pages | =",
    ]
    assert call("month_lines", []) == []


def test_book_lines():
    """book_lines gives the sample log's three book lines, in alphabetical order."""
    assert tidy(call("book_lines", sample())) == REPORT[10:]
    assert call("book_lines", []) == []


def test_book_details():
    """book_lines is right for a log of 50 pages in 60 minutes of b, then 20 pages in 30 of a, then 10 pages in 40 of b."""
    log = [
        session("2026-01-17", "b", 50, 60),
        session("2026-01-18", "a", 20, 30),
        session("2026-01-19", "b", 10, 40),
    ]
    assert tidy(call("book_lines", log)) == [
        "a: 1 sitting, 20 pages, best speed 40.0 pages/hour",
        "b: 2 sittings, 60 pages, best speed 50.0 pages/hour",
    ]


def test_report_lines():
    """report_lines gives the whole report for the sample log, as a list of lines."""
    assert tidy(call("report_lines", sample())) == REPORT


def test_another_log():
    """report_lines gives the right report for a second log: five sessions on three other books, from November 2025 to January 2026."""
    assert tidy(call("report_lines", winter())) == WINTER_REPORT


def test_nothing_read():
    """report_lines gives the one line the spec asks for when the log has no sessions."""
    assert tidy(call("report_lines", [])) == ["Nothing read yet"]


def test_write_report():
    """write_report puts every line in the file, one per line, replacing what was there."""
    call("write_report", "wr.txt", ["old", "older", "oldest"])
    call("write_report", "wr.txt", ["By month", "", "2026-01 | 25 pages | ="])
    assert Path("wr.txt").read_text(encoding="utf-8").splitlines() == [
        "By month",
        "",
        "2026-01 | 25 pages | =",
    ]


def test_leaves_sessions_alone():
    """No function changes the list of sessions it's given, or the sessions in it."""
    log = winter()
    for name in ("pages_by_month", "month_lines", "book_lines", "report_lines"):
        call(name, log)
        assert log == winter(), name


def test_docstrings():
    """Every function the spec names has a docstring."""
    names = (
        "pages_by_month",
        "bar",
        "month_lines",
        "book_lines",
        "report_lines",
        "write_report",
        "main",
    )
    for name in names:
        assert (function(name).__doc__ or "").strip() != "", name


def test_program():
    """Run directly, the file prints the sample log's report and leaves the same lines in reading.txt."""
    assert tidy(run().splitlines()) == REPORT
    saved = Path("reading.txt")
    assert saved.exists()
    assert tidy(saved.read_text(encoding="utf-8").splitlines()) == REPORT
