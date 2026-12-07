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


def test_good_row():
    """parse_hike turns a good row into a hike, with km as a float and minutes as an int."""
    try:
        got = function("parse_hike")(row())
    except Exception as error:
        raise AssertionError(
            f"parse_hike stopped with {type(error).__name__} on a good row: {error}"
        ) from None
    want = {"date": "2026-03-07", "trail": "Ridge Loop", "km": 8.4, "minutes": 150}
    assert got == want, f"parse_hike returned {got!r}, not {want!r}"


def test_bad_rows():
    """parse_hike raises ValueError with the right message for a bad date, trail, km and minutes."""
    assert problem_of(row(date="26-05-09")) == "date must look like 2026-03-07"
    assert problem_of(row(date="2026-03/07")) == "date must look like 2026-03-07"
    assert problem_of(row(trail="")) == "trail is missing"
    assert problem_of(row(km="far")) == "km must be a number above 0"
    assert problem_of(row(km="0")) == "km must be a number above 0"
    assert problem_of(row(minutes="2h20")) == "minutes must be a whole number above 0"
    assert problem_of(row(minutes="90.5")) == "minutes must be a whole number above 0"


def test_program():
    """Running the program prints the tests' message, the counts and the four problems."""
    got = run()
    assert got == PROGRAM, f"Your program printed:\n{got}"
