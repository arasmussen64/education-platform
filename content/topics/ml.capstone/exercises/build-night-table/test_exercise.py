from pathlib import Path

import numpy as np

from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call of the learner's code goes through outcome().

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


def test_split_rows():
    """split_rows(10, 3) gives 6, 2 and 2 row numbers and split_rows(23, 3) gives 13, 4 and 6: every row once, the parts in the order the seeded shuffle gives them, and another seed gives another shuffle."""
    for n, sizes in ((10, (6, 2, 2)), (23, (13, 4, 6))):
        kind, parts = outcome("split_rows", n, 3)
        assert kind == "returned" and isinstance(parts, (tuple, list)) and len(parts) == 3
        parts = [np.asarray(part) for part in parts]
        assert tuple(len(part) for part in parts) == sizes
        order = np.random.default_rng(3).permutation(n)
        assert np.concatenate(parts).tolist() == order.tolist()
    other = returned("split_rows", 23, 4)
    assert np.concatenate([np.asarray(part) for part in other]).tolist() == np.random.default_rng(4).permutation(23).tolist()


def test_scaler():
    """fit_scaler gives the means [2, 5, 10] and spreads [1, 0, 4] of the columns of [[1, 5, 6], [3, 5, 14]]; scale then gives [2, 0, -0.5] for the row [4, 5, 8], with the column that has no spread all zeros."""
    X = np.array([[1.0, 5.0, 6.0], [3.0, 5.0, 14.0]])
    kind, got = outcome("fit_scaler", X)
    assert kind == "returned" and isinstance(got, (tuple, list)) and len(got) == 2
    assert close(got[0], [2.0, 5.0, 10.0]) and close(got[1], [1.0, 0.0, 4.0])
    mean, spread = np.array([2.0, 5.0, 10.0]), np.array([1.0, 0.0, 4.0])
    with np.errstate(all="ignore"):
        assert close(returned("scale", X, mean, spread), [[-1.0, 0.0, -1.0], [1.0, 0.0, 1.0]])
        assert close(returned("scale", np.array([[4.0, 5.0, 8.0]]), mean, spread), [[2.0, 0.0, -0.5]])
        assert close(returned("scale", np.array([[4.0, 9.0, 8.0]]), mean, spread), [[2.0, 0.0, -0.5]])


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


def test_prepare():
    """prepare(feed, notes, 9) on 40 good nights gives 24, 8 and 8 rows; data["mean"] and data["spread"] are those of the training rows; and all three splits are scaled with them."""
    feed, notes = a_feed()
    X = np.array([[one["evening"][field] for field in FIELDS] for one in feed], dtype=float)
    y = np.array([int(note["frost"]) for note in notes])
    order = np.random.default_rng(9).permutation(40)
    train, val, test = order[:24], order[24:32], order[32:]
    mean, spread = X[train].mean(axis=0), X[train].std(axis=0)
    kind, data = outcome("prepare", feed, notes, 9)
    assert kind == "returned" and isinstance(data, dict)
    for key in ("X_train", "y_train", "X_val", "y_val", "X_test", "y_test", "mean", "spread"):
        assert key in data, key
    assert close(data["mean"], mean) and close(data["spread"], spread)
    assert close(data["X_train"], (X[train] - mean) / spread)
    assert close(data["X_val"], (X[val] - mean) / spread)
    assert close(data["X_test"], (X[test] - mean) / spread)
    for key, rows in (("y_train", train), ("y_val", val), ("y_test", test)):
        assert np.asarray(data[key]).tolist() == y[rows].tolist(), key


def test_leaves_alone():
    """No function changes what it's given: the feed, the nights, the notes, and the arrays handed to fit_scaler and scale read the same afterwards."""
    feed = [record("2026-01-02", temp_c=1), record("2026-01-01", cloud=None), record("2026-01-02", temp_c=2)]
    same = [record("2026-01-02", temp_c=1), record("2026-01-01", cloud=None), record("2026-01-02", temp_c=2)]
    nights = returned("latest_good", feed)
    assert feed == same
    returned("problem_counts", feed)
    assert feed == same
    notes = [{"date": "2026-01-02", "frost": True}]
    kept = [dict(one) for one in nights]
    returned("join_frost", nights, notes)
    assert nights == kept and notes == [{"date": "2026-01-02", "frost": True}]
    X = np.array([[1.0, 5.0], [3.0, 9.0]])
    mean, spread = np.array([2.0, 7.0]), np.array([1.0, 2.0])
    returned("fit_scaler", X)
    returned("scale", X, mean, spread)
    assert X.tolist() == [[1.0, 5.0], [3.0, 9.0]]
    assert mean.tolist() == [2.0, 7.0] and spread.tolist() == [1.0, 2.0]
    big_feed, big_notes = a_feed(10)
    same_feed, same_notes = a_feed(10)
    returned("prepare", big_feed, big_notes, 1)
    assert big_feed == same_feed and big_notes == same_notes


def count_asserts():
    source = Path("solution.py").read_text(encoding="utf-8")
    return sum(1 for line in source.splitlines() if line.strip().startswith(("assert ", "assert(")))


def test_tests():
    """test_scale has 3 or more asserts, passes, and fails when scale is swapped for one that hands its array back unchanged."""
    assert count_asserts() >= 3
    test = function("test_scale")
    try:
        test()
    except Exception as error:
        raise AssertionError(f"test_scale stopped with {type(error).__name__}") from None
    import solution

    original = solution.scale
    solution.scale = lambda X, mean, spread: X
    caught = False
    try:
        test()
    except AssertionError:
        caught = True
    except Exception:
        # A test that crashes on a wrong answer has noticed it too.
        caught = True
    finally:
        solution.scale = original
    assert caught


def test_program():
    """Run directly, the file prints the tests' message and then the eleven lines about the sample feed."""
    assert run() == PROGRAM
