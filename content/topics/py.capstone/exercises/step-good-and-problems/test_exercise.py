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


def test_no_file():
    """read_rows gives [] when there's no such file."""
    got = call("read_rows", "no-such-log.csv")
    assert got == [], f"read_rows returned {got!r} for a file that doesn't exist, not []"


def test_good_hikes():
    """good_hikes gives a hike for each good row, in order, and skips the bad ones."""
    rows = [row(km="far"), row(trail="Lake Shore", km="5.5", minutes="80"), row(trail=""), row()]
    got = call("good_hikes", rows)
    want = [
        {"date": "2026-03-07", "trail": "Lake Shore", "km": 5.5, "minutes": 80},
        {"date": "2026-03-07", "trail": "Ridge Loop", "km": 8.4, "minutes": 150},
    ]
    assert got == want, f"good_hikes returned {got!r}"


def test_problems():
    """problems gives a line for each bad row: its line number in the file, then what's wrong."""
    rows = [row(km="far"), row(), row(), row(trail="")]
    got = call("problems", rows)
    want = ["line 2: km must be a number above 0", "line 5: trail is missing"]
    assert got == want, f"problems returned {got!r}, not {want!r}"


def test_program():
    """Running the program prints the tests' message, the counts and the four problems."""
    got = run()
    assert got == PROGRAM, f"Your program printed:\n{got}"
