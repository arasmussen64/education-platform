from checks import function, run

PROGRAM = (
    "Hikes: 5\n"
    "Longest: 12.5 km on Summit Path\n"
    "Its pace: 23.2 min per km\n"
    "Ridge Loop: hikes 2, km 16.8\n"
    "Lake Shore: hikes 2, km 11.0\n"
    "Summit Path: hikes 1, km 12.5\n"
    "Latest: 2026-05-02\n"
    "Latest: 2026-04-18\n"
    "Log starts: 2026-03-07\n"
)


def hike(date, trail, km, minutes):
    return {"date": date, "trail": trail, "km": km, "minutes": minutes}


def some_hikes():
    """A fresh log for each test, oldest first, that isn't the program's own sample."""
    return [
        hike("2026-01-10", "Old Quarry", 4.0, 50),
        hike("2026-01-24", "Fen Walk", 9.5, 133),
        hike("2026-02-07", "Old Quarry", 4.0, 46),
        hike("2026-02-21", "Old Quarry", 6.5, 91),
    ]


def call(name, *args):
    """Call the learner's function, turning a crash into a failed test that says what happened."""
    try:
        return function(name)(*args)
    except AssertionError:
        raise
    except Exception as error:
        shown = ", ".join(repr(arg) if not isinstance(arg, list) else "the log" for arg in args)
        raise AssertionError(
            f"{name}({shown}) stopped with {type(error).__name__}: {error}"
        ) from None


def test_pace():
    """pace gives the minutes for each km: 12.5 for 4 km in 50 minutes, 14.0 for 9.5 km in 133."""
    got = call("pace", hike("d", "t", 4.0, 50))
    assert got == 12.5, f"pace gave {got!r} for 4 km in 50 minutes, not 12.5"
    got = call("pace", hike("d", "t", 9.5, 133))
    assert got == 14.0, f"pace gave {got!r} for 9.5 km in 133 minutes, not 14.0"


def test_longest():
    """longest gives the hike with the most km, wherever it is in the log, and None for a log with no hikes."""
    hikes = some_hikes()
    got = call("longest", hikes)
    assert got == hikes[1], f"longest gave {got!r}, not the 9.5 km hike"
    got = call("longest", [hikes[0], hikes[3]])
    assert got == hikes[3], f"longest gave {got!r}, not the 6.5 km hike"
    got = call("longest", [])
    assert got is None, f"longest gave {got!r} for an empty log, not None"


def test_by_trail():
    """by_trail gives every trail its own count and its own total km."""
    got = call("by_trail", some_hikes())
    want = {"Old Quarry": {"hikes": 3, "km": 14.5}, "Fen Walk": {"hikes": 1, "km": 9.5}}
    assert got == want, f"by_trail gave {got!r}"
    assert call("by_trail", []) == {}, "by_trail should give {} for an empty log"


def test_latest():
    """latest gives the last hikes of the log, newest first, and leaves the log in the order it was."""
    hikes = some_hikes()
    got = call("latest", hikes, 2)
    assert got == [some_hikes()[3], some_hikes()[2]], f"latest(the log, 2) gave {got!r}"
    assert hikes == some_hikes(), "after latest(the log, 2), the log itself is in a different order"
    got = call("latest", hikes, 10)
    assert len(got) == 4, f"latest(the log, 10) gave {len(got)} hikes from a log of 4"
    assert hikes == some_hikes(), "after latest(the log, 10), the log itself is in a different order"


def test_program():
    """Prints the nine lines the prompt shows."""
    got = run()
    assert got == PROGRAM, f"Your program printed:\n{got}"
