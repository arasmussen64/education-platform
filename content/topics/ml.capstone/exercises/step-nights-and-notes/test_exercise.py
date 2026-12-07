from pathlib import Path

import numpy as np

from checks import function, run


PROGRAM = (
    "frostwatch: all checks passed\n"
    "Records: 18\n"
    "Problem: no humidity, 2\n"
    "Problem: wind_kmh out of range, 1\n"
    "Problem: no cloud, 2\n"
    "Problem: no temp_c, 1\n"
    "Good nights: 11, with a frost note: 10\n"
    "Train 6, validation 2, test 2\n"
    "Frost on 4 of the 6 training nights\n"
    "Training means: [3.75, 67.67, 9.17, 0.38]\n"
    "Training spreads: [2.98, 14.86, 8.11, 0.37]\n"
    "First validation night: [1.76, 1.5, 1.58, 1.66]\n"
)


FIELDS = ["temp_c", "humidity", "wind_kmh", "cloud"]


LEFT_OUT = "left out"


def record(date="2026-01-05", **changes):
    """A record as the station sends it. A reading given as LEFT_OUT has no key at all."""
    evening = {"temp_c": 3.0, "humidity": 60, "wind_kmh": 5.0, "cloud": 0.5}
    evening.update(changes)
    return {"date": date, "evening": {k: v for k, v in evening.items() if v != LEFT_OUT}}


def night(date, temp_c, humidity, wind_kmh, cloud):
    return {"date": date, "temp_c": temp_c, "humidity": humidity, "wind_kmh": wind_kmh, "cloud": cloud}


def outcome(name, *args):
    """What a call of the learner's function did: ("returned", value) or ("crashed", the error's name)."""
    call = function(name)
    try:
        return ("returned", call(*args))
    except Exception as error:
        return ("crashed", type(error).__name__)


def returned(name, *args):
    """The value the learner's function returned; a crash fails the test."""
    kind, value = outcome(name, *args)
    assert kind == "returned", f"{name} stopped with {value}"
    return value


def as_array(value, shape=None):
    """The value as a float array, or None when it can't be one of that shape."""
    try:
        array = np.asarray(value, dtype=float)
    except Exception:
        return None
    if shape is not None and array.shape != shape:
        return None
    return array


def close(value, expected):
    expected = np.asarray(expected, dtype=float)
    array = as_array(value, expected.shape)
    return array is not None and bool(np.allclose(array, expected))


def test_problem_counts():
    """problem_counts gives {"no cloud": 2, "temp_c out of range": 1} for a feed with those three bad records among good ones, in the order first met, and {} for a feed with none."""
    feed = [
        record("2026-01-01"),
        record("2026-01-02", cloud=None),
        record("2026-01-03", temp_c=77),
        record("2026-01-04"),
        record("2026-01-05", cloud=LEFT_OUT),
    ]
    kind, counts = outcome("problem_counts", feed)
    assert kind == "returned" and counts == {"no cloud": 2, "temp_c out of range": 1}
    assert list(counts) == ["no cloud", "temp_c out of range"]
    assert outcome("problem_counts", [record(), record()]) == ("returned", {})
    assert outcome("problem_counts", []) == ("returned", {})


def test_latest_good():
    """latest_good gives one flat night for each good record, in date order whatever order they were sent in, with every reading a float, and [] for an empty feed."""
    feed = [
        record("2026-02-10", temp_c=4, humidity=70),
        record("2026-01-30", wind_kmh=-5),
        record("2026-02-02", temp_c=-2.5, cloud=0.25),
        record("2025-12-31", wind_kmh=2),
    ]
    kind, nights = outcome("latest_good", feed)
    assert kind == "returned"
    assert nights == [
        night("2025-12-31", 3.0, 60.0, 2.0, 0.5),
        night("2026-02-02", -2.5, 60.0, 5.0, 0.25),
        night("2026-02-10", 4.0, 70.0, 5.0, 0.5),
    ]
    assert all(type(one[field]) is float for one in nights for field in FIELDS)
    assert outcome("latest_good", []) == ("returned", [])


def test_resent():
    """When a date is sent more than once, latest_good keeps its last good record: good then good; good then bad; bad then good; and three sent out of order."""
    feed = [
        record("2026-01-01", temp_c=1.0),
        record("2026-01-02", temp_c=2.0),
        record("2026-01-03", temp_c=None),
        record("2026-01-01", temp_c=1.5),
        record("2026-01-02", temp_c=99),
        record("2026-01-03", temp_c=3.5),
        record("2026-01-01", temp_c=1.7),
    ]
    kind, nights = outcome("latest_good", feed)
    assert kind == "returned"
    assert [(one["date"], one["temp_c"]) for one in nights] == [
        ("2026-01-01", 1.7),
        ("2026-01-02", 2.0),
        ("2026-01-03", 3.5),
    ]


def test_join():
    """join_frost gives the dates, X and y of the nights that have a note, in the nights' order: X a float array with the columns temp_c, humidity, wind_kmh, cloud, y an int array of 1s and 0s. With no such night, X has the shape (0, 4)."""
    nights = [
        night("2026-01-01", 1.0, 50.0, 2.0, 0.1),
        night("2026-01-02", 6.0, 80.0, 9.0, 0.9),
        night("2026-01-04", -1.5, 45.0, 0.0, 0.0),
        night("2026-01-07", 3.0, 66.0, 4.0, 0.4),
    ]
    notes = [
        {"date": "2026-01-07", "frost": False},
        {"date": "2026-01-03", "frost": True},
        {"date": "2026-01-01", "frost": True},
        {"date": "2026-01-04", "frost": True},
    ]
    kind, got = outcome("join_frost", nights, notes)
    assert kind == "returned" and isinstance(got, (tuple, list)) and len(got) == 3
    dates, X, y = got
    assert list(dates) == ["2026-01-01", "2026-01-04", "2026-01-07"]
    assert isinstance(X, np.ndarray) and X.dtype.kind == "f"
    assert close(X, [[1.0, 50.0, 2.0, 0.1], [-1.5, 45.0, 0.0, 0.0], [3.0, 66.0, 4.0, 0.4]])
    assert isinstance(y, np.ndarray) and y.dtype.kind == "i" and y.tolist() == [1, 1, 0]
    kind, got = outcome("join_frost", nights, [{"date": "2026-03-03", "frost": True}])
    assert kind == "returned" and isinstance(got, (tuple, list)) and len(got) == 3
    assert list(got[0]) == [] and np.shape(got[1]) == (0, 4) and np.shape(got[2]) == (0,)


class Date(str):
    """A date that counts how often it is compared for equality. Hashing and ordering are free."""

    compared = 0

    def __eq__(self, other):
        Date.compared += 1
        return str.__eq__(self, other)

    def __ne__(self, other):
        Date.compared += 1
        return str.__ne__(self, other)

    __hash__ = str.__hash__


def test_join_scales():
    """join_frost of 400 nights with 400 notes compares two dates for equality at most 5,000 times."""
    rng = np.random.default_rng(11)
    days = [f"2026-{1 + i // 28:02d}-{1 + i % 28:02d}" for i in range(420)]
    nights = [night(Date(day), 1.0, 50.0, 2.0, 0.1) for day in days[:400]]
    notes = [{"date": Date(days[i]), "frost": bool(i % 3 == 0)} for i in rng.permutation(420)[:400]]
    noted = {str(note["date"]) for note in notes}
    Date.compared = 0
    kind, got = outcome("join_frost", nights, notes)
    compared = Date.compared
    assert kind == "returned" and isinstance(got, (tuple, list)) and len(got) == 3
    assert [str(date) for date in got[0]] == [day for day in days[:400] if day in noted]
    assert compared <= 5000, compared


def a_feed(n=40):
    """n good records and a note for each, with readings no two columns share."""
    rng = np.random.default_rng(5)
    feed = []
    notes = []
    for i in range(n):
        date = f"2026-{1 + i // 28:02d}-{1 + i % 28:02d}"
        feed.append(
            record(
                date,
                temp_c=float(np.round(rng.normal(5, 4), 1)) + 0.25,
                humidity=int(rng.integers(40, 99)),
                wind_kmh=float(np.round(rng.random() * 30, 1)) + 0.5,
                cloud=float(np.round(0.05 + 0.9 * rng.random(), 2)),
            )
        )
        notes.append({"date": date, "frost": bool(feed[-1]["evening"]["temp_c"] < 4)})
    return feed, notes


def count_asserts():
    source = Path("solution.py").read_text(encoding="utf-8")
    return sum(1 for line in source.splitlines() if line.strip().startswith(("assert ", "assert(")))


def test_program():
    """Run directly, the file prints the tests' message and then the eleven lines about the sample feed."""
    assert run() == PROGRAM
