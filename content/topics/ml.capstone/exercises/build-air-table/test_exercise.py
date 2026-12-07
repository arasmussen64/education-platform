from pathlib import Path

import numpy as np

from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call of the learner's code goes through outcome().

PROGRAM = (
    "airwatch: all checks passed\n"
    "Records: 19\n"
    "Problem: pm25 not reported, 2\n"
    "Problem: temp_c not reported, 2\n"
    "Problem: wind_kmh not reported, 1\n"
    "Problem: temp_c not between -30 and 45, 1\n"
    "Good evenings: 11, in the bulletin: 10\n"
    "Train 6, validation 2, test 2\n"
    "Training runs from 2026-01-05 to 2026-01-14\n"
    "Alerts after 3 of the 6 training evenings\n"
    "Training means: [36.17, 8.67, 3.17]\n"
    "Training spreads: [20.86, 8.09, 3.59]\n"
    "Last test evening: [1.43, -0.82, -0.88]\n"
)

READINGS = ["pm25", "wind_kmh", "temp_c"]
LEFT_OUT = "left out"


def record(date="2026-01-05", **changes):
    """A record as the monitor sends it. A reading given as LEFT_OUT has no key at all."""
    evening = {"pm25": 20.0, "wind_kmh": 5.0, "temp_c": 3}
    evening.update(changes)
    return {"date": date, "evening": {k: v for k, v in evening.items() if v != LEFT_OUT}}


def evening(date, pm25, wind_kmh, temp_c):
    return {"date": date, "pm25": pm25, "wind_kmh": wind_kmh, "temp_c": temp_c}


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


def close(value, expected):
    expected = np.asarray(expected, dtype=float)
    try:
        array = np.asarray(value, dtype=float)
    except Exception:
        return False
    return array.shape == expected.shape and bool(np.allclose(array, expected))


def test_problem_good():
    """problem gives None for a record with nothing wrong, and for readings at the very ends of their ranges: pm25 0 and 500, wind 0 and 150, temp_c -30 and 45."""
    assert outcome("problem", record()) == ("returned", None)
    assert outcome("problem", record(pm25=0, wind_kmh=0, temp_c=-30)) == ("returned", None)
    assert outcome("problem", record(pm25=500, wind_kmh=150, temp_c=45)) == ("returned", None)
    assert outcome("problem", record(temp_c=0.0)) == ("returned", None)


def test_problem_missing():
    """problem names a reading that wasn't reported: a wind_kmh key left out, a temp_c of None, a pm25 of "off", a wind_kmh of "off", and a record with no evening at all."""
    assert outcome("problem", record(wind_kmh=LEFT_OUT)) == ("returned", "wind_kmh not reported")
    assert outcome("problem", record(temp_c=None)) == ("returned", "temp_c not reported")
    assert outcome("problem", record(pm25="off")) == ("returned", "pm25 not reported")
    assert outcome("problem", record(wind_kmh="off")) == ("returned", "wind_kmh not reported")
    assert outcome("problem", record(temp_c="off")) == ("returned", "temp_c not reported")
    assert outcome("problem", {"date": "2026-01-05"}) == ("returned", "pm25 not reported")


def test_problem_range():
    """problem names a reading outside its range: pm25 900 and -2, wind 150.5 and -1, temp_c 99 and -31."""
    for changes, expected in (
        ({"pm25": 900.0}, "pm25 not between 0 and 500"),
        ({"pm25": -2}, "pm25 not between 0 and 500"),
        ({"wind_kmh": 150.5}, "wind_kmh not between 0 and 150"),
        ({"wind_kmh": -1}, "wind_kmh not between 0 and 150"),
        ({"temp_c": 99.0}, "temp_c not between -30 and 45"),
        ({"temp_c": -31}, "temp_c not between -30 and 45"),
    ):
        assert outcome("problem", record(**changes)) == ("returned", expected), changes


def test_problem_order():
    """A record with two things wrong reports one of them: pm25 900 and a wind of "off"; pm25 900 and no temp_c; wind 400 and temp_c -80; a pm25 of "off" and no wind."""
    assert outcome("problem", record(pm25=900.0, wind_kmh="off")) == ("returned", "wind_kmh not reported")
    assert outcome("problem", record(pm25=900.0, temp_c=LEFT_OUT)) == ("returned", "temp_c not reported")
    assert outcome("problem", record(wind_kmh=400, temp_c=-80)) == ("returned", "wind_kmh not between 0 and 150")
    assert outcome("problem", record(pm25="off", wind_kmh=None)) == ("returned", "pm25 not reported")


def test_problem_counts():
    """problem_counts gives {"temp_c not reported": 2, "pm25 not between 0 and 500": 1} for a feed with those three bad records among good ones, in the order first met, and {} for a feed with none."""
    feed = [
        record("2026-01-01"),
        record("2026-01-02", temp_c="off"),
        record("2026-01-03", pm25=777),
        record("2026-01-04"),
        record("2026-01-05", temp_c=LEFT_OUT),
    ]
    kind, counts = outcome("problem_counts", feed)
    assert kind == "returned" and counts == {"temp_c not reported": 2, "pm25 not between 0 and 500": 1}
    assert list(counts) == ["temp_c not reported", "pm25 not between 0 and 500"]
    assert outcome("problem_counts", [record(), record()]) == ("returned", {})
    assert outcome("problem_counts", []) == ("returned", {})


def test_last_sent():
    """last_sent gives one flat evening for each date whose record is good, in date order whatever order they were sent in, with every reading a float, and [] for an empty feed."""
    feed = [
        record("2026-02-10", pm25=4, wind_kmh=7),
        record("2026-01-30", wind_kmh=-5),
        record("2026-02-02", temp_c=-2.5),
        record("2025-12-31", pm25=2),
    ]
    kind, evenings = outcome("last_sent", feed)
    assert kind == "returned"
    assert evenings == [
        evening("2025-12-31", 2.0, 5.0, 3.0),
        evening("2026-02-02", 20.0, 5.0, -2.5),
        evening("2026-02-10", 4.0, 7.0, 3.0),
    ]
    assert all(type(one[name]) is float for one in evenings for name in READINGS)
    assert outcome("last_sent", []) == ("returned", [])


def test_resent():
    """When a date is sent more than once, only its last record counts: good then good keeps the second; good then bad leaves the date out; bad then good keeps the good one; good, bad, good keeps the last."""
    feed = [
        record("2026-01-01", pm25=11.0),
        record("2026-01-02", pm25=12.0),
        record("2026-01-03", pm25="off"),
        record("2026-01-04", pm25=14.0),
        record("2026-01-01", pm25=11.5),
        record("2026-01-02", pm25=9999),
        record("2026-01-03", pm25=13.5),
        record("2026-01-04", pm25=None),
        record("2026-01-04", pm25=14.9),
    ]
    kind, evenings = outcome("last_sent", feed)
    assert kind == "returned"
    assert [(one["date"], one["pm25"]) for one in evenings] == [
        ("2026-01-01", 11.5),
        ("2026-01-03", 13.5),
        ("2026-01-04", 14.9),
    ]


def test_join():
    """join_bulletin gives the dates, X and y of the evenings the bulletin has an entry for, in the evenings' order: X a float array with the columns pm25, wind_kmh, temp_c, y an int array of 1s and 0s. With no such evening, X has the shape (0, 3)."""
    evenings = [
        evening("2026-01-01", 30.0, 1.5, 4.0),
        evening("2026-01-02", 11.0, 9.0, 8.0),
        evening("2026-01-04", 60.0, 3.0, -1.0),
        evening("2026-01-07", 21.0, 1.0, 2.0),
    ]
    bulletin = [
        {"date": "2026-01-07", "alert": False},
        {"date": "2026-01-03", "alert": True},
        {"date": "2026-01-01", "alert": True},
        {"date": "2026-01-04", "alert": True},
    ]
    kind, got = outcome("join_bulletin", evenings, bulletin)
    assert kind == "returned" and isinstance(got, (tuple, list)) and len(got) == 3
    dates, X, y = got
    assert list(dates) == ["2026-01-01", "2026-01-04", "2026-01-07"]
    assert isinstance(X, np.ndarray) and X.dtype.kind == "f"
    assert close(X, [[30.0, 1.5, 4.0], [60.0, 3.0, -1.0], [21.0, 1.0, 2.0]])
    assert isinstance(y, np.ndarray) and y.dtype.kind == "i" and y.tolist() == [1, 1, 0]
    kind, got = outcome("join_bulletin", evenings, [{"date": "2026-03-03", "alert": True}])
    assert kind == "returned" and isinstance(got, (tuple, list)) and len(got) == 3
    assert list(got[0]) == [] and np.shape(got[1]) == (0, 3) and np.shape(got[2]) == (0,)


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
    """join_bulletin of 400 evenings with 400 bulletin entries compares two dates for equality at most 5,000 times."""
    rng = np.random.default_rng(13)
    days = [f"2026-{1 + i // 28:02d}-{1 + i % 28:02d}" for i in range(420)]
    evenings = [evening(Date(day), 20.0, 5.0, 3.0) for day in days[:400]]
    bulletin = [{"date": Date(days[i]), "alert": bool(i % 3 == 0)} for i in rng.permutation(420)[:400]]
    listed = {str(entry["date"]) for entry in bulletin}
    Date.compared = 0
    kind, got = outcome("join_bulletin", evenings, bulletin)
    compared = Date.compared
    assert kind == "returned" and isinstance(got, (tuple, list)) and len(got) == 3
    assert [str(date) for date in got[0]] == [day for day in days[:400] if day in listed]
    assert compared <= 5000, compared


def test_split_rows():
    """split_rows(10) gives the rows 0 to 5, then 6 and 7, then 8 and 9; split_rows(23) gives 13, 4 and 6 rows, 0 to 22 in order."""
    kind, parts = outcome("split_rows", 10)
    assert kind == "returned" and isinstance(parts, (tuple, list)) and len(parts) == 3
    assert [np.asarray(part).tolist() for part in parts] == [[0, 1, 2, 3, 4, 5], [6, 7], [8, 9]]
    parts = [np.asarray(part) for part in returned("split_rows", 23)]
    assert tuple(len(part) for part in parts) == (13, 4, 6)
    assert np.concatenate(parts).tolist() == list(range(23))


def test_scaler():
    """fit_scaler gives the means [3, 5, 10] and spreads [2, 0, 4] of the columns of [[1, 5, 6], [3, 5, 10], [5, 5, 14]]; scale then gives [2, 0, -0.5] for the row [7, 5, 8], with the column that has no spread all zeros."""
    X = np.array([[1.0, 5.0, 6.0], [3.0, 5.0, 10.0], [5.0, 5.0, 14.0]])
    kind, got = outcome("fit_scaler", X)
    assert kind == "returned" and isinstance(got, (tuple, list)) and len(got) == 2
    assert close(got[0], [3.0, 5.0, 10.0]) and close(got[1], [2.0, 0.0, 4.0])
    mean, spread = np.array([3.0, 5.0, 10.0]), np.array([2.0, 0.0, 4.0])
    with np.errstate(all="ignore"):
        assert close(returned("scale", X, mean, spread), [[-1.0, 0.0, -1.0], [0.0, 0.0, 0.0], [1.0, 0.0, 1.0]])
        assert close(returned("scale", np.array([[7.0, 5.0, 8.0]]), mean, spread), [[2.0, 0.0, -0.5]])
        assert close(returned("scale", np.array([[7.0, 9.0, 8.0]]), mean, spread), [[2.0, 0.0, -0.5]])


def a_feed(n=40):
    """n good records and a bulletin entry for each, sent in a shuffled order, with readings no two columns share."""
    rng = np.random.default_rng(7)
    feed = []
    bulletin = []
    for i in range(n):
        date = f"2026-{1 + i // 28:02d}-{1 + i % 28:02d}"
        feed.append(
            record(
                date,
                pm25=float(np.round(1 + rng.random() * 90, 1)),
                wind_kmh=float(np.round(0.5 + rng.random() * 30, 1)),
                temp_c=float(np.round(rng.normal(5, 4), 1)) + 0.25,
            )
        )
        bulletin.append({"date": date, "alert": bool(feed[-1]["evening"]["pm25"] > 50)})
    sent = [feed[i] for i in rng.permutation(n)]
    return feed, sent, bulletin


def test_prepare():
    """prepare on 40 good evenings, sent out of order, gives the earliest 24 for training, the next 8 for validation and the latest 8 for the test; data["mean"] and data["spread"] are those of the training rows; and all three splits are scaled with them."""
    in_order, sent, bulletin = a_feed()
    X = np.array([[one["evening"][name] for name in READINGS] for one in in_order], dtype=float)
    y = np.array([int(entry["alert"]) for entry in bulletin])
    train, val, test = np.arange(24), np.arange(24, 32), np.arange(32, 40)
    mean, spread = X[train].mean(axis=0), X[train].std(axis=0, ddof=1)
    kind, data = outcome("prepare", sent, bulletin)
    assert kind == "returned" and isinstance(data, dict)
    for key in ("X_train", "y_train", "X_val", "y_val", "X_test", "y_test", "mean", "spread"):
        assert key in data, key
    assert close(data["mean"], mean) and close(data["spread"], spread)
    for key, rows in (("X_train", train), ("X_val", val), ("X_test", test)):
        assert close(data[key], (X[rows] - mean) / spread), key
    for key, rows in (("y_train", train), ("y_val", val), ("y_test", test)):
        assert np.asarray(data[key]).tolist() == y[rows].tolist(), key


def test_leaves_alone():
    """No function changes what it's given: the feed, the evenings, the bulletin, and the arrays handed to fit_scaler and scale read the same afterwards."""
    feed = [record("2026-01-02", pm25=1), record("2026-01-01", temp_c=None), record("2026-01-02", pm25=2)]
    same = [record("2026-01-02", pm25=1), record("2026-01-01", temp_c=None), record("2026-01-02", pm25=2)]
    evenings = returned("last_sent", feed)
    assert feed == same
    returned("problem_counts", feed)
    assert feed == same
    bulletin = [{"date": "2026-01-02", "alert": True}]
    kept = [dict(one) for one in evenings]
    returned("join_bulletin", evenings, bulletin)
    assert evenings == kept and bulletin == [{"date": "2026-01-02", "alert": True}]
    X = np.array([[1.0, 5.0], [3.0, 9.0]])
    mean, spread = np.array([2.0, 7.0]), np.array([1.0, 2.0])
    returned("fit_scaler", X)
    returned("scale", X, mean, spread)
    assert X.tolist() == [[1.0, 5.0], [3.0, 9.0]]
    assert mean.tolist() == [2.0, 7.0] and spread.tolist() == [1.0, 2.0]
    _, big_feed, big_bulletin = a_feed(10)
    _, same_feed, same_bulletin = a_feed(10)
    returned("prepare", big_feed, big_bulletin)
    assert big_feed == same_feed and big_bulletin == same_bulletin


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
    """Run directly, the file prints the tests' message and then the twelve lines about the sample feed."""
    assert run() == PROGRAM
