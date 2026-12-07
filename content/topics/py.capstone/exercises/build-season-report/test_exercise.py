from pathlib import Path

from checks import function, run

# Hidden tests (see build-hike-log's): each checks one part, fails with an
# assert and never crashes, and its docstring is written as if it were in
# the prompt.

REPORT = [
    "Hikes: 9",
    "Distance: 69.1 km",
    "Longest: 12.5 km on Summit Path, 2026-04-18",
    "",
    "By month",
    "2026-03 | 13.9 km | ##",
    "2026-04 | 26.9 km | #####",
    "2026-05 | 28.3 km | #####",
    "",
    "By trail",
    "Lake Shore: 3 hikes, 17.0 km, best pace 14.0 min/km",
    "Mill Lane: 2 hikes, 14.4 km, best pace 13.9 min/km",
    "Ridge Loop: 3 hikes, 25.2 km, best pace 16.7 min/km",
    "Summit Path: 1 hike, 12.5 km, best pace 23.2 min/km",
]

WINTER_REPORT = [
    "Hikes: 5",
    "Distance: 38.6 km",
    "Longest: 11.0 km on Old Railway, 2025-11-22",
    "",
    "By month",
    "2025-11 | 11.0 km | ##",
    "2025-12 | 4.2 km |",
    "2026-01 | 23.4 km | ####",
    "",
    "By trail",
    "Beacon Hill: 2 hikes, 8.4 km, best pace 13.3 min/km",
    "Old Railway: 1 hike, 11.0 km, best pace 13.0 min/km",
    "Tarn Round: 2 hikes, 19.2 km, best pace 14.0 min/km",
]


def hike(date, trail, km, minutes):
    return {"date": date, "trail": trail, "km": km, "minutes": minutes}


def sample():
    """A fresh copy of the prompt's sample log."""
    return [
        hike("2026-03-07", "Ridge Loop", 8.4, 150),
        hike("2026-03-21", "Lake Shore", 5.5, 80),
        hike("2026-04-04", "Ridge Loop", 8.4, 160),
        hike("2026-04-18", "Summit Path", 12.5, 290),
        hike("2026-04-25", "Lake Shore", 6.0, 95),
        hike("2026-05-02", "Lake Shore", 5.5, 77),
        hike("2026-05-09", "Mill Lane", 7.2, 100),
        hike("2026-05-16", "Ridge Loop", 8.4, 140),
        hike("2026-05-30", "Mill Lane", 7.2, 104),
    ]


def winter():
    """A second log: other trails, two years, and not typed in date order."""
    return [
        hike("2026-01-17", "Tarn Round", 9.6, 144),
        hike("2025-12-06", "Beacon Hill", 4.2, 63),
        hike("2026-01-03", "Beacon Hill", 4.2, 56),
        hike("2025-11-22", "Old Railway", 11.0, 143),
        hike("2026-01-31", "Tarn Round", 9.6, 134),
    ]


def call(name, *args):
    """The learner's function's result, or a failed assert if it stops with an error."""
    f = function(name)
    try:
        return f(*args)
    except Exception as error:
        raise AssertionError(f"{name} stopped with {type(error).__name__}") from None


def tidy(lines):
    """The lines without spaces at their ends, so an empty bar may leave one or not."""
    assert isinstance(lines, list), "expected a list of lines"
    for line in lines:
        assert isinstance(line, str), "every line must be text"
    return [line.rstrip() for line in lines]


def close(got, want):
    """Whether two totals are the same, give or take what adding floats loses."""
    return isinstance(got, (int, float)) and abs(got - want) < 1e-6


def test_km_by_month():
    """km_by_month totals the sample log's km as 13.9, 26.9 and 28.3 for 2026-03, 2026-04 and 2026-05, and gives {} for no hikes."""
    got = call("km_by_month", sample())
    assert isinstance(got, dict)
    assert list(got) == ["2026-03", "2026-04", "2026-05"]
    assert close(got["2026-03"], 13.9) and close(got["2026-04"], 26.9)
    assert close(got["2026-05"], 28.3)
    assert call("km_by_month", []) == {}


def test_months_in_order():
    """km_by_month puts the months in calendar order for a log typed in as January 2026, December 2025, January 2026, November 2025."""
    got = call("km_by_month", winter())
    assert isinstance(got, dict)
    assert list(got) == ["2025-11", "2025-12", "2026-01"]
    assert close(got["2026-01"], 23.4) and close(got["2025-12"], 4.2)


def test_bar():
    """bar gives ## for 13.9, ##### for 26.9 and for 25, # for 5, and an empty string for 4.9 and for 0."""
    assert call("bar", 13.9) == "##"
    assert call("bar", 26.9) == "#####"
    assert call("bar", 25) == "#####"
    assert call("bar", 25.0) == "#####"
    assert call("bar", 5) == "#"
    assert call("bar", 4.9) == ""
    assert call("bar", 0) == ""


def test_month_lines():
    """month_lines gives the sample log's three month lines, and the right lines for a month of 25.0 km and one of 3.0 km."""
    assert tidy(call("month_lines", sample())) == REPORT[5:8]
    log = [hike("2026-02-17", "b", 3.0, 45), hike("2026-01-18", "a", 25.0, 400)]
    assert tidy(call("month_lines", log)) == ["2026-01 | 25.0 km | #####", "2026-02 | 3.0 km |"]
    assert call("month_lines", []) == []


def test_trail_lines():
    """trail_lines gives the sample log's four trail lines, in alphabetical order."""
    assert tidy(call("trail_lines", sample())) == REPORT[10:]
    assert call("trail_lines", []) == []


def test_trail_details():
    """trail_lines is right for a log of 10 km in 150 minutes on b, then 4 km in 48 on a, then 2 km in 50 on b."""
    log = [
        hike("2026-01-17", "b", 10.0, 150),
        hike("2026-01-18", "a", 4.0, 48),
        hike("2026-01-19", "b", 2.0, 50),
    ]
    assert tidy(call("trail_lines", log)) == [
        "a: 1 hike, 4.0 km, best pace 12.0 min/km",
        "b: 2 hikes, 12.0 km, best pace 15.0 min/km",
    ]


def test_report_lines():
    """report_lines gives the whole report for the sample log, as a list of lines."""
    assert tidy(call("report_lines", sample())) == REPORT


def test_another_log():
    """report_lines gives the right report for a second log: five hikes on three other trails, from November 2025 to January 2026."""
    assert tidy(call("report_lines", winter())) == WINTER_REPORT


def test_no_hikes():
    """report_lines gives the one line the spec asks for when the log has no hikes."""
    assert tidy(call("report_lines", [])) == ["No hikes yet"]


def test_write_report():
    """write_report puts every line in the file, one per line, replacing what was there."""
    call("write_report", "wr.txt", ["old", "older", "oldest"])
    call("write_report", "wr.txt", ["By month", "", "2026-01 | 25.0 km | #####"])
    assert Path("wr.txt").read_text(encoding="utf-8").splitlines() == [
        "By month",
        "",
        "2026-01 | 25.0 km | #####",
    ]


def test_leaves_hikes_alone():
    """No function changes the list of hikes it's given, or the hikes in it."""
    log = winter()
    for name in ("km_by_month", "month_lines", "trail_lines", "report_lines"):
        call(name, log)
        assert log == winter(), name


def test_docstrings():
    """Every function the spec names has a docstring."""
    names = (
        "km_by_month",
        "bar",
        "month_lines",
        "trail_lines",
        "report_lines",
        "write_report",
        "main",
    )
    for name in names:
        assert (function(name).__doc__ or "").strip() != "", name


def test_program():
    """Run directly, the file prints the sample log's report and leaves the same lines in report.txt."""
    assert tidy(run().splitlines()) == REPORT
    saved = Path("report.txt")
    assert saved.exists()
    assert tidy(saved.read_text(encoding="utf-8").splitlines()) == REPORT
