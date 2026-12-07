import csv
from pathlib import Path

from checks import function, printed, run

# Hidden tests, in the shape of build-hike-commands': each checks one part,
# fails with an assert and never crashes.

HELP = "Commands: sessions, time, piece NAME, log DATE;PIECE;MINUTES, help, done"


def session_of(date, piece, minutes):
    return {"date": date, "piece": piece, "minutes": minutes}


def sample():
    """A fresh copy of the prompt's sample log."""
    return [
        session_of("2026-01-05", "Scales", 15),
        session_of("2026-01-05", "Minuet in G", 30),
        session_of("2026-01-08", "Minuet in G", 25),
        session_of("2026-01-10", "Gymnopedie", 25),
        session_of("2026-01-12", "Scales", 30),
    ]


def short():
    """A second, shorter log with other pieces."""
    return [
        session_of("2026-03-01", "Fur Elise", 20),
        session_of("2026-03-02", "Arpeggios", 25),
    ]


def command(sessions, line):
    """What run_command returns, or a failed assert if it stops with an error."""
    run_command = function("run_command")
    try:
        return run_command(sessions, line)
    except Exception as error:
        raise AssertionError(f"run_command stopped with {type(error).__name__}") from None


def typed_in(typed):
    """What the whole program prints when these lines are typed, or a failed assert if it stops."""
    try:
        return run("".join(line + "\n" for line in typed)).splitlines()
    except Exception as error:
        raise AssertionError(f"the program stopped with {type(error).__name__}") from None


def saved_rows(path):
    """The rows of a saved log, read back with the csv module."""
    assert Path(path).exists(), f"{path} wasn't written"
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def same_log(rows, sessions):
    """Whether rows read back from a file hold the same sessions."""
    if len(rows) != len(sessions):
        return False
    for row, wanted in zip(rows, sessions):
        if set(row) != {"date", "piece", "minutes"}:
            return False
        try:
            minutes = int(row["minutes"])
        except (TypeError, ValueError):
            return False
        if (row["date"], row["piece"], minutes) != (
            wanted["date"],
            wanted["piece"],
            wanted["minutes"],
        ):
            return False
    return True


def test_sessions_and_time():
    """sessions and time give the right line for the sample log, for a log of two sessions of 20 and 25 minutes, for one of 60 minutes and for a log of none."""
    assert command(sample(), "sessions") == ["Sessions: 5"]
    assert command(sample(), "time") == ["Time: 2 h 5 min"]
    assert command(short(), "sessions") == ["Sessions: 2"]
    assert command(short(), "time") == ["Time: 0 h 45 min"]
    assert command([session_of("2026-03-01", "Fur Elise", 60)], "time") == ["Time: 1 h 0 min"]
    assert command([], "sessions") == ["Sessions: 0"]
    assert command([], "time") == ["Time: 0 h 0 min"]


def test_piece():
    """piece Minuet in G and piece Scales list that piece's sessions, in order; piece Minuet and piece Nocturne say there are none."""
    assert command(sample(), "piece Minuet in G") == ["2026-01-05: 30 min", "2026-01-08: 25 min"]
    assert command(sample(), "piece Scales") == ["2026-01-05: 15 min", "2026-01-12: 30 min"]
    assert command(sample(), "piece Minuet") == ["Nothing logged for Minuet"]
    assert command(sample(), "piece Nocturne") == ["Nothing logged for Nocturne"]
    assert command([], "piece Scales") == ["Nothing logged for Scales"]


def test_log():
    """log 2026-01-13;Gymnopedie;40 puts that session at the end of the log, with minutes an int, and says so."""
    sessions = sample()
    assert command(sessions, "log 2026-01-13;Gymnopedie;40") == ["Logged: Gymnopedie, 40 min"]
    assert sessions == [*sample(), session_of("2026-01-13", "Gymnopedie", 40)]
    assert type(sessions[-1]["minutes"]) is int
    assert command(sessions, "log 2026-01-14;Minuet in G;35") == ["Logged: Minuet in G, 35 min"]
    assert len(sessions) == 7
    assert command(sessions, "sessions") == ["Sessions: 7"]
    assert command(sessions, "time") == ["Time: 3 h 20 min"]


def test_log_refused():
    """A log with minutes ages, 12.5, 0 or -5, with the minutes left off, or written with commas gives one Not logged line and leaves the log as it was."""
    bad = (
        "log 2026-01-13;Gymnopedie;ages",
        "log 2026-01-13;Gymnopedie;12.5",
        "log 2026-01-13;Gymnopedie;0",
        "log 2026-01-13;Gymnopedie;-5",
        "log 2026-01-13;Gymnopedie",
        "log 2026-01-13,Gymnopedie,40",
    )
    for line in bad:
        sessions = short()
        got = command(sessions, line)
        assert isinstance(got, list) and len(got) == 1, line
        assert isinstance(got[0], str) and got[0][:12] == "Not logged: ", line
        assert len(got[0]) > len("Not logged: "), line
        assert sessions == short(), line


def test_other_lines():
    """help gives the help line; hm, timer, times, session, pieces, logged and piece on its own are unknown commands; an empty line gives no lines at all."""
    assert command(sample(), "help") == [HELP]
    for line in ("hm", "timer", "times", "session", "pieces", "logged", "piece"):
        assert command(sample(), line) == [f"Unknown command: {line}"], line
    assert command(sample(), "") == []


def test_only_log_changes_the_log():
    """sessions, time, piece, help and an unknown command leave the log exactly as it was."""
    sessions = sample()
    for line in ("sessions", "time", "piece Scales", "piece Nocturne", "help", "hm", ""):
        command(sessions, line)
        assert sessions == sample(), line


def test_returns_not_prints():
    """run_command returns its lines as a list of text and prints nothing itself."""
    run_command = function("run_command")
    for line in ("sessions", "piece Scales", "log 2026-01-13;Gymnopedie;40", "hm"):
        sessions = sample()
        try:
            shown = printed(run_command, sessions, line)
        except Exception as error:
            raise AssertionError(f"run_command stopped with {type(error).__name__}") from None
        assert shown == "", line
        got = command(sample(), line)
        assert isinstance(got, list) and len(got) >= 1, line
        for part in got:
            assert isinstance(part, str), line


def test_save_log():
    """save_log writes a CSV file that reads back as the same sessions, header first, replacing what was there."""
    save_log = function("save_log")
    Path("log.csv").write_text("something old\n" * 30, encoding="utf-8")
    try:
        save_log("log.csv", short())
    except Exception as error:
        raise AssertionError(f"save_log stopped with {type(error).__name__}") from None
    lines = Path("log.csv").read_text(encoding="utf-8").splitlines()
    assert lines[:1] == ["date,piece,minutes"]
    assert len(lines) == 3
    assert same_log(saved_rows("log.csv"), short())
    save_log("empty.csv", [])
    assert Path("empty.csv").read_text(encoding="utf-8").splitlines() == ["date,piece,minutes"]


def test_whole_session():
    """Typing time, a log, time, piece Gymnopedie, hm and done prints what the prompt's example shows."""
    typed = ["time", "log 2026-01-13;Gymnopedie;40", "time", "piece Gymnopedie", "hm", "done"]
    assert typed_in(typed) == [
        "Time: 2 h 5 min",
        "Logged: Gymnopedie, 40 min",
        "Time: 2 h 45 min",
        "2026-01-10: 25 min",
        "2026-01-13: 40 min",
        "Unknown command: hm",
        "Saved 6 sessions to practice.csv",
    ]


def test_done():
    """done ends the program: typed first it prints only the Saved line, and nothing typed after it is carried out."""
    assert typed_in(["done"]) == ["Saved 5 sessions to practice.csv"]
    assert typed_in(["sessions", "done", "time", "hm"]) == [
        "Sessions: 5",
        "Saved 5 sessions to practice.csv",
    ]


def test_saved_file():
    """After two logs, one of them refused, and done, practice.csv holds the sample log and the one new session."""
    Path("practice.csv").write_text("left over\n", encoding="utf-8")
    typed = ["log 2026-01-13;Arpeggios;20", "log 2026-01-14;Arpeggios;ages", "done"]
    assert typed_in(typed)[-1:] == ["Saved 6 sessions to practice.csv"]
    assert same_log(
        saved_rows("practice.csv"), [*sample(), session_of("2026-01-13", "Arpeggios", 20)]
    )


def test_docstrings():
    """run_command, save_log and main each have a docstring."""
    for name in ("run_command", "save_log", "main"):
        assert (function(name).__doc__ or "").strip() != "", name
