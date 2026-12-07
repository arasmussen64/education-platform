import csv
from pathlib import Path

from checks import function, printed, run

# Hidden tests (see build-hike-log's): each checks one part, fails with an
# assert and never crashes, and its docstring is written as if it were in
# the prompt.

HELP = "Commands: count, total, trail NAME, add DATE,TRAIL,KM,MINUTES, help, quit"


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


def short():
    """A second, shorter log with other trails."""
    return [
        hike("2026-01-10", "Old Quarry", 4.0, 50),
        hike("2026-01-24", "Fen Walk", 9.5, 133),
        hike("2026-02-07", "Old Quarry", 6.5, 91),
    ]


def command(hikes, line):
    """What run_command returns, or a failed assert if it stops with an error."""
    run_command = function("run_command")
    try:
        return run_command(hikes, line)
    except Exception as error:
        raise AssertionError(f"run_command stopped with {type(error).__name__}") from None


def session(typed):
    """What the whole program prints when these lines are typed, or a failed assert if it stops."""
    try:
        return run("".join(line + "\n" for line in typed)).splitlines()
    except Exception as error:
        raise AssertionError(f"the program stopped with {type(error).__name__}") from None


def saved_rows(path):
    """The rows of a saved log, read back the way Stage 1 reads one."""
    assert Path(path).exists(), f"{path} wasn't written"
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def same_log(rows, hikes):
    """Whether rows read back from a file hold the same hikes, however the numbers were written."""
    if len(rows) != len(hikes):
        return False
    for row, wanted in zip(rows, hikes):
        if set(row) != {"date", "trail", "km", "minutes"}:
            return False
        try:
            km, minutes = float(row["km"]), int(row["minutes"])
        except (TypeError, ValueError):
            return False
        if (row["date"], row["trail"], km, minutes) != (
            wanted["date"],
            wanted["trail"],
            wanted["km"],
            wanted["minutes"],
        ):
            return False
    return True


def test_count_and_total():
    """count and total give the right line for the sample log, for a log of three hikes and for a log of none."""
    assert command(sample(), "count") == ["Hikes: 9"]
    assert command(sample(), "total") == ["Distance: 69.1 km"]
    assert command(short(), "count") == ["Hikes: 3"]
    assert command(short(), "total") == ["Distance: 20.0 km"]
    assert command([], "count") == ["Hikes: 0"]
    assert command([], "total") == ["Distance: 0.0 km"]


def test_trail():
    """trail Lake Shore and trail Mill Lane list that trail's hikes, in order; trail Ridge and trail Nowhere say there are none."""
    assert command(sample(), "trail Lake Shore") == [
        "2026-03-21: 5.5 km in 80 min",
        "2026-04-25: 6.0 km in 95 min",
        "2026-05-02: 5.5 km in 77 min",
    ]
    assert command(sample(), "trail Mill Lane") == [
        "2026-05-09: 7.2 km in 100 min",
        "2026-05-30: 7.2 km in 104 min",
    ]
    assert command(sample(), "trail Ridge") == ["No hikes on Ridge"]
    assert command(sample(), "trail Nowhere") == ["No hikes on Nowhere"]
    assert command([], "trail Lake Shore") == ["No hikes on Lake Shore"]


def test_add():
    """add 2026-06-06,Mill Lane,7.2,98 puts that hike at the end of the log, with km a float and minutes an int, and says so."""
    hikes = sample()
    assert command(hikes, "add 2026-06-06,Mill Lane,7.2,98") == ["Added: Mill Lane, 7.2 km"]
    assert hikes == [*sample(), hike("2026-06-06", "Mill Lane", 7.2, 98)]
    assert type(hikes[-1]["km"]) is float and type(hikes[-1]["minutes"]) is int
    assert command(hikes, "add 2026-06-13,Fen Walk,10,120") == ["Added: Fen Walk, 10.0 km"]
    assert len(hikes) == 11 and hikes[-1]["km"] == 10.0
    assert type(hikes[-1]["km"]) is float
    assert command(hikes, "count") == ["Hikes: 11"]
    assert command(hikes, "total") == ["Distance: 86.3 km"]


def test_add_refused():
    """An add with km far, with km 0, with minutes 1h, with minutes 0, or with the minutes left off gives one Not added line and leaves the log as it was."""
    bad = (
        "add 2026-06-06,Mill Lane,far,98",
        "add 2026-06-06,Mill Lane,0,98",
        "add 2026-06-06,Mill Lane,7.2,1h",
        "add 2026-06-06,Mill Lane,7.2,0",
        "add 2026-06-06,Mill Lane,7.2",
    )
    for line in bad:
        hikes = short()
        got = command(hikes, line)
        assert isinstance(got, list) and len(got) == 1, line
        assert isinstance(got[0], str) and got[0][:11] == "Not added: ", line
        assert len(got[0]) > len("Not added: "), line
        assert hikes == short(), line


def test_other_lines():
    """help gives the help line; wat, totals, counts, trailhead, added and trail on its own are unknown commands; an empty line gives no lines at all."""
    assert command(sample(), "help") == [HELP]
    for line in ("wat", "totals", "counts", "trailhead", "added", "trail"):
        assert command(sample(), line) == [f"Unknown command: {line}"], line
    assert command(sample(), "") == []


def test_only_add_changes_the_log():
    """count, total, trail, help and an unknown command leave the log exactly as it was."""
    hikes = sample()
    for line in ("count", "total", "trail Lake Shore", "trail Nowhere", "help", "wat", ""):
        command(hikes, line)
        assert hikes == sample(), line


def test_returns_not_prints():
    """run_command returns its lines as a list of text and prints nothing itself."""
    run_command = function("run_command")
    for line in ("count", "trail Lake Shore", "add 2026-06-06,Mill Lane,7.2,98", "wat"):
        hikes = sample()
        try:
            shown = printed(run_command, hikes, line)
        except Exception as error:
            raise AssertionError(f"run_command stopped with {type(error).__name__}") from None
        assert shown == "", line
        got = command(sample(), line)
        assert isinstance(got, list) and len(got) >= 1, line
        for part in got:
            assert isinstance(part, str), line


def test_save_log():
    """save_log writes a CSV file that reads back as the same hikes, header first, replacing what was there."""
    save_log = function("save_log")
    Path("log.csv").write_text("something old\n" * 30, encoding="utf-8")
    try:
        save_log("log.csv", short())
    except Exception as error:
        raise AssertionError(f"save_log stopped with {type(error).__name__}") from None
    lines = Path("log.csv").read_text(encoding="utf-8").splitlines()
    assert lines[:1] == ["date,trail,km,minutes"]
    assert len(lines) == 4
    assert same_log(saved_rows("log.csv"), short())
    save_log("empty.csv", [])
    assert Path("empty.csv").read_text(encoding="utf-8").splitlines() == ["date,trail,km,minutes"]


def test_session():
    """Typing count, an add, count, trail Mill Lane, wat and quit prints what the prompt's example session shows."""
    typed = ["count", "add 2026-06-06,Mill Lane,7.2,98", "count", "trail Mill Lane", "wat", "quit"]
    assert session(typed) == [
        "Hikes: 9",
        "Added: Mill Lane, 7.2 km",
        "Hikes: 10",
        "2026-05-09: 7.2 km in 100 min",
        "2026-05-30: 7.2 km in 104 min",
        "2026-06-06: 7.2 km in 98 min",
        "Unknown command: wat",
        "Saved 10 hikes to hikes.csv",
    ]


def test_quit():
    """quit ends the program: typed first it prints only the Saved line, and nothing typed after it is carried out."""
    assert session(["quit"]) == ["Saved 9 hikes to hikes.csv"]
    assert session(["total", "quit", "count", "wat"]) == [
        "Distance: 69.1 km",
        "Saved 9 hikes to hikes.csv",
    ]


def test_saved_file():
    """After a session with two adds, one of them refused, hikes.csv holds the sample log and the one new hike."""
    Path("hikes.csv").write_text("left over\n", encoding="utf-8")
    typed = ["add 2026-06-06,Fen Walk,9.5,131", "add 2026-06-07,Fen Walk,lots,131", "quit"]
    assert session(typed)[-1:] == ["Saved 10 hikes to hikes.csv"]
    assert same_log(saved_rows("hikes.csv"), [*sample(), hike("2026-06-06", "Fen Walk", 9.5, 131)])


def test_docstrings():
    """run_command, save_log and main each have a docstring."""
    for name in ("run_command", "save_log", "main"):
        assert (function(name).__doc__ or "").strip() != "", name
