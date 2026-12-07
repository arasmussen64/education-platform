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


def test_problem_good():
    """problem gives None for a record with nothing wrong, and for readings at the very ends of their ranges: -40 and 50 C, humidity 0 and 100, wind 0 and 200, cloud 0 and 1."""
    assert outcome("problem", record()) == ("returned", None)
    assert outcome("problem", record(temp_c=-40, humidity=0, wind_kmh=0, cloud=0)) == ("returned", None)
    assert outcome("problem", record(temp_c=50, humidity=100, wind_kmh=200, cloud=1)) == ("returned", None)
    assert outcome("problem", record(temp_c=0.0, cloud=0.0)) == ("returned", None)


def test_problem_missing():
    """problem names a reading that isn't there: a humidity key left out, a cloud of None, a temp_c of None, and a record with no evening at all."""
    assert outcome("problem", record(humidity=LEFT_OUT)) == ("returned", "no humidity")
    assert outcome("problem", record(cloud=None)) == ("returned", "no cloud")
    assert outcome("problem", record(temp_c=None)) == ("returned", "no temp_c")
    assert outcome("problem", record(wind_kmh=LEFT_OUT)) == ("returned", "no wind_kmh")
    assert outcome("problem", {"date": "2026-01-05"}) == ("returned", "no temp_c")


def test_problem_range():
    """problem names a reading outside its range: wind -999 and 200.5, temp_c 50.5 and -41, humidity 101 and -1, cloud 1.2 and -0.1."""
    for changes, expected in (
        ({"wind_kmh": -999}, "wind_kmh out of range"),
        ({"wind_kmh": 200.5}, "wind_kmh out of range"),
        ({"temp_c": 50.5}, "temp_c out of range"),
        ({"temp_c": -41}, "temp_c out of range"),
        ({"humidity": 101}, "humidity out of range"),
        ({"humidity": -1}, "humidity out of range"),
        ({"cloud": 1.2}, "cloud out of range"),
        ({"cloud": -0.1}, "cloud out of range"),
    ):
        assert outcome("problem", record(**changes)) == ("returned", expected), changes


def test_problem_order():
    """A record with two things wrong reports one of them: no cloud and a temp_c of 61; humidity 120 and wind -1; no humidity and no cloud; no wind and a humidity of 300."""
    assert outcome("problem", record(temp_c=61, cloud=LEFT_OUT)) == ("returned", "no cloud")
    assert outcome("problem", record(humidity=120, wind_kmh=-1)) == ("returned", "humidity out of range")
    assert outcome("problem", record(humidity=None, cloud=None)) == ("returned", "no humidity")
    assert outcome("problem", record(humidity=300, wind_kmh=LEFT_OUT)) == ("returned", "no wind_kmh")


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
