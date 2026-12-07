from pathlib import Path

import numpy as np

from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call of the learner's code goes through outcome().

PROGRAM = (
    "crossings: all checks passed\n"
    "Records: 18\n"
    "Problem: visibility_km missing, 1\n"
    "Problem: wave_m must be 0 to 12, 1\n"
    "Problem: wind_kmh missing, 2\n"
    "Problem: wind_kmh must be 0 to 150, 1\n"
    "Good mornings: 11, in the log: 10\n"
    "Newest: 2026-10-15, oldest: 2026-10-01\n"
    "Train 7, validation 1, test 2\n"
    "Cancelled on 2 of the 7 training mornings\n"
    "Training lows: [5.0, 0.2, 4.0]\n"
    "Training highs: [52.0, 2.8, 25.0]\n"
    "First test morning: [1.0, 1.0, 0.0]\n"
)

READINGS = ["wind_kmh", "wave_m", "visibility_km"]
LEFT_OUT = "left out"


def record(day="2026-01-05", **changes):
    """A record as the station sends it. A reading given as LEFT_OUT has no key at all."""
    morning = {"wind_kmh": 20.0, "wave_m": 1.0, "visibility_km": 10}
    morning.update(changes)
    return {"day": day, "morning": {k: v for k, v in morning.items() if v != LEFT_OUT}}


def morning(day, wind_kmh, wave_m, visibility_km):
    return {"day": day, "wind_kmh": wind_kmh, "wave_m": wave_m, "visibility_km": visibility_km}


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
    """problem gives None for a record with nothing wrong, and for readings at the very ends of their ranges: wind 0 and 150, waves 0 and 12, visibility 0 and 50."""
    assert outcome("problem", record()) == ("returned", None)
    assert outcome("problem", record(wind_kmh=0, wave_m=0, visibility_km=0)) == ("returned", None)
    assert outcome("problem", record(wind_kmh=150, wave_m=12, visibility_km=50)) == ("returned", None)
    assert outcome("problem", record(wave_m=0.0)) == ("returned", None)


def test_problem_missing():
    """problem names a reading that isn't there: a wave_m key left out, a visibility_km of None, a wind_kmh of None, and a record with no morning at all."""
    assert outcome("problem", record(wave_m=LEFT_OUT)) == ("returned", "wave_m missing")
    assert outcome("problem", record(visibility_km=None)) == ("returned", "visibility_km missing")
    assert outcome("problem", record(wind_kmh=None)) == ("returned", "wind_kmh missing")
    assert outcome("problem", {"day": "2026-01-05"}) == ("returned", "wind_kmh missing")


def test_problem_range():
    """problem names a reading outside its range: wind -3 and 150.5, waves 31 and -0.1, visibility 51 and -1."""
    for changes, expected in (
        ({"wind_kmh": -3}, "wind_kmh must be 0 to 150"),
        ({"wind_kmh": 150.5}, "wind_kmh must be 0 to 150"),
        ({"wave_m": 31.0}, "wave_m must be 0 to 12"),
        ({"wave_m": -0.1}, "wave_m must be 0 to 12"),
        ({"visibility_km": 51}, "visibility_km must be 0 to 50"),
        ({"visibility_km": -1}, "visibility_km must be 0 to 50"),
    ):
        assert outcome("problem", record(**changes)) == ("returned", expected), changes


def test_problem_order():
    """A record with two things wrong reports one of them: wind 170 and no wave_m; no wind and waves of 99; waves of 31 and no visibility; no wave_m and a visibility of 80."""
    assert outcome("problem", record(wind_kmh=170, wave_m=LEFT_OUT)) == ("returned", "wind_kmh must be 0 to 150")
    assert outcome("problem", record(wind_kmh=None, wave_m=99)) == ("returned", "wind_kmh missing")
    assert outcome("problem", record(wave_m=31, visibility_km=LEFT_OUT)) == ("returned", "wave_m must be 0 to 12")
    assert outcome("problem", record(wave_m=None, visibility_km=80)) == ("returned", "wave_m missing")


def test_problem_counts():
    """problem_counts gives {"wave_m missing": 2, "wind_kmh must be 0 to 150": 1} for a feed with those three bad records among good ones, in the order first met, and {} for a feed with none."""
    feed = [
        record("2026-01-01"),
        record("2026-01-02", wave_m=None),
        record("2026-01-03", wind_kmh=400),
        record("2026-01-04"),
        record("2026-01-05", wave_m=LEFT_OUT),
    ]
    kind, counts = outcome("problem_counts", feed)
    assert kind == "returned" and counts == {"wave_m missing": 2, "wind_kmh must be 0 to 150": 1}
    assert list(counts) == ["wave_m missing", "wind_kmh must be 0 to 150"]
    assert outcome("problem_counts", [record(), record()]) == ("returned", {})
    assert outcome("problem_counts", []) == ("returned", {})


def test_first_good():
    """first_good gives one flat morning for each good record, newest day first whatever order they were sent in, with every reading a float, and [] for an empty feed."""
    feed = [
        record("2026-02-10", wind_kmh=4, visibility_km=7),
        record("2026-01-30", wave_m=-5),
        record("2026-02-02", wave_m=2.5),
        record("2025-12-31", wind_kmh=2),
    ]
    kind, mornings = outcome("first_good", feed)
    assert kind == "returned"
    assert mornings == [
        morning("2026-02-10", 4.0, 1.0, 7.0),
        morning("2026-02-02", 20.0, 2.5, 10.0),
        morning("2025-12-31", 2.0, 1.0, 10.0),
    ]
    assert all(type(one[name]) is float for one in mornings for name in READINGS)
    assert outcome("first_good", []) == ("returned", [])


def test_resent():
    """When a day is sent more than once, first_good keeps its first good record: good then good; good then bad; bad then good; and three sent out of order."""
    feed = [
        record("2026-01-01", wind_kmh=11.0),
        record("2026-01-02", wind_kmh=12.0),
        record("2026-01-03", wind_kmh=None),
        record("2026-01-01", wind_kmh=11.5),
        record("2026-01-02", wind_kmh=999),
        record("2026-01-03", wind_kmh=13.5),
        record("2026-01-01", wind_kmh=11.7),
        record("2026-01-03", wind_kmh=13.9),
    ]
    kind, mornings = outcome("first_good", feed)
    assert kind == "returned"
    assert [(one["day"], one["wind_kmh"]) for one in mornings] == [
        ("2026-01-03", 13.5),
        ("2026-01-02", 12.0),
        ("2026-01-01", 11.0),
    ]


def test_join():
    """join_log gives the days, X and y of the mornings that have a log entry, in the mornings' order: X a float array with the columns wind_kmh, wave_m, visibility_km, y an int array of 1s and 0s. With no such morning, X has the shape (0, 3)."""
    mornings = [
        morning("2026-01-07", 30.0, 1.5, 4.0),
        morning("2026-01-04", 11.0, 0.4, 20.0),
        morning("2026-01-02", 60.0, 3.0, 9.0),
        morning("2026-01-01", 21.0, 1.0, 12.0),
    ]
    log = [
        {"day": "2026-01-01", "cancelled": False},
        {"day": "2026-01-03", "cancelled": True},
        {"day": "2026-01-07", "cancelled": True},
        {"day": "2026-01-02", "cancelled": True},
    ]
    kind, got = outcome("join_log", mornings, log)
    assert kind == "returned" and isinstance(got, (tuple, list)) and len(got) == 3
    days, X, y = got
    assert list(days) == ["2026-01-07", "2026-01-02", "2026-01-01"]
    assert isinstance(X, np.ndarray) and X.dtype.kind == "f"
    assert close(X, [[30.0, 1.5, 4.0], [60.0, 3.0, 9.0], [21.0, 1.0, 12.0]])
    assert isinstance(y, np.ndarray) and y.dtype.kind == "i" and y.tolist() == [1, 1, 0]
    kind, got = outcome("join_log", mornings, [{"day": "2026-03-03", "cancelled": True}])
    assert kind == "returned" and isinstance(got, (tuple, list)) and len(got) == 3
    assert list(got[0]) == [] and np.shape(got[1]) == (0, 3) and np.shape(got[2]) == (0,)


class Day(str):
    """A day that counts how often it is compared for equality. Hashing and ordering are free."""

    compared = 0

    def __eq__(self, other):
        Day.compared += 1
        return str.__eq__(self, other)

    def __ne__(self, other):
        Day.compared += 1
        return str.__ne__(self, other)

    __hash__ = str.__hash__


def test_join_scales():
    """join_log of 400 mornings with 400 log entries compares two days for equality at most 5,000 times."""
    rng = np.random.default_rng(12)
    days = [f"2026-{1 + i // 28:02d}-{1 + i % 28:02d}" for i in range(420)]
    mornings = [morning(Day(day), 20.0, 1.0, 10.0) for day in days[:400]]
    log = [{"day": Day(days[i]), "cancelled": bool(i % 3 == 0)} for i in rng.permutation(420)[:400]]
    logged = {str(entry["day"]) for entry in log}
    Day.compared = 0
    kind, got = outcome("join_log", mornings, log)
    compared = Day.compared
    assert kind == "returned" and isinstance(got, (tuple, list)) and len(got) == 3
    assert [str(day) for day in got[0]] == [day for day in days[:400] if day in logged]
    assert compared <= 5000, compared


def test_split_rows():
    """split_rows(10, 3) gives 7, 1 and 2 row numbers and split_rows(23, 3) gives 16, 3 and 4: every row once, the parts in the order the seeded shuffle gives them, and another seed gives another shuffle."""
    for n, sizes in ((10, (7, 1, 2)), (23, (16, 3, 4))):
        kind, parts = outcome("split_rows", n, 3)
        assert kind == "returned" and isinstance(parts, (tuple, list)) and len(parts) == 3
        parts = [np.asarray(part) for part in parts]
        assert tuple(len(part) for part in parts) == sizes
        order = np.random.default_rng(3).permutation(n)
        assert np.concatenate(parts).tolist() == order.tolist()
    other = returned("split_rows", 23, 4)
    assert np.concatenate([np.asarray(part) for part in other]).tolist() == np.random.default_rng(4).permutation(23).tolist()


def test_scaler():
    """fit_scaler gives the lows [1, 5, 6] and highs [3, 5, 14] of the columns of [[1, 5, 6], [3, 5, 14], [2, 5, 8]]; scale then gives [0.5, 0, 0.25] for the row [2, 5, 8], with the column that has no width all zeros."""
    X = np.array([[1.0, 5.0, 6.0], [3.0, 5.0, 14.0], [2.0, 5.0, 8.0]])
    kind, got = outcome("fit_scaler", X)
    assert kind == "returned" and isinstance(got, (tuple, list)) and len(got) == 2
    assert close(got[0], [1.0, 5.0, 6.0]) and close(got[1], [3.0, 5.0, 14.0])
    low, high = np.array([1.0, 5.0, 6.0]), np.array([3.0, 5.0, 14.0])
    with np.errstate(all="ignore"):
        assert close(returned("scale", X, low, high), [[0.0, 0.0, 0.0], [1.0, 0.0, 1.0], [0.5, 0.0, 0.25]])
        assert close(returned("scale", np.array([[2.0, 9.0, 8.0]]), low, high), [[0.5, 0.0, 0.25]])


def test_scale_limits():
    """With lows of [1, 6] and highs of [3, 14], scale gives [1, 0] for the row [4, 2] and [0, 1] for the row [-7, 30]: nothing below 0 or above 1."""
    low, high = np.array([1.0, 6.0]), np.array([3.0, 14.0])
    assert close(returned("scale", np.array([[4.0, 2.0], [-7.0, 30.0], [2.0, 10.0]]), low, high), [[1.0, 0.0], [0.0, 1.0], [0.5, 0.5]])


def a_feed(n=40):
    """n good records and a log entry for each, with readings no two columns share."""
    rng = np.random.default_rng(6)
    feed = []
    log = []
    for i in range(n):
        day = f"2026-{1 + i // 28:02d}-{1 + i % 28:02d}"
        feed.append(
            record(
                day,
                wind_kmh=float(np.round(1 + rng.random() * 80, 1)),
                wave_m=float(np.round(0.1 + rng.random() * 4, 2)),
                visibility_km=float(np.round(0.5 + rng.random() * 30, 1)),
            )
        )
        log.append({"day": day, "cancelled": bool(feed[-1]["morning"]["wind_kmh"] > 45)})
    return feed, log


def test_prepare():
    """prepare(feed, log, 9) on 40 good mornings gives 28, 6 and 6 rows; data["low"] and data["high"] are those of the training rows; and all three splits are scaled with them."""
    feed, log = a_feed()
    newest_first = sorted(range(40), key=lambda i: feed[i]["day"], reverse=True)
    X = np.array([[feed[i]["morning"][name] for name in READINGS] for i in newest_first], dtype=float)
    y = np.array([int(log[i]["cancelled"]) for i in newest_first])
    order = np.random.default_rng(9).permutation(40)
    train, val, test = order[:28], order[28:34], order[34:]
    low, high = X[train].min(axis=0), X[train].max(axis=0)
    kind, data = outcome("prepare", feed, log, 9)
    assert kind == "returned" and isinstance(data, dict)
    for key in ("X_train", "y_train", "X_val", "y_val", "X_test", "y_test", "low", "high"):
        assert key in data, key
    assert close(data["low"], low) and close(data["high"], high)
    for key, rows in (("X_train", train), ("X_val", val), ("X_test", test)):
        assert close(data[key], np.clip((X[rows] - low) / (high - low), 0.0, 1.0)), key
    for key, rows in (("y_train", train), ("y_val", val), ("y_test", test)):
        assert np.asarray(data[key]).tolist() == y[rows].tolist(), key


def test_leaves_alone():
    """No function changes what it's given: the feed, the mornings, the log, and the arrays handed to fit_scaler and scale read the same afterwards."""
    feed = [record("2026-01-02", wind_kmh=1), record("2026-01-01", wave_m=None), record("2026-01-02", wind_kmh=2)]
    same = [record("2026-01-02", wind_kmh=1), record("2026-01-01", wave_m=None), record("2026-01-02", wind_kmh=2)]
    mornings = returned("first_good", feed)
    assert feed == same
    returned("problem_counts", feed)
    assert feed == same
    log = [{"day": "2026-01-02", "cancelled": True}]
    kept = [dict(one) for one in mornings]
    returned("join_log", mornings, log)
    assert mornings == kept and log == [{"day": "2026-01-02", "cancelled": True}]
    X = np.array([[1.0, 5.0], [3.0, 9.0]])
    low, high = np.array([1.0, 5.0]), np.array([3.0, 9.0])
    returned("fit_scaler", X)
    returned("scale", X, low, high)
    assert X.tolist() == [[1.0, 5.0], [3.0, 9.0]]
    assert low.tolist() == [1.0, 5.0] and high.tolist() == [3.0, 9.0]
    big_feed, big_log = a_feed(10)
    same_feed, same_log = a_feed(10)
    returned("prepare", big_feed, big_log, 1)
    assert big_feed == same_feed and big_log == same_log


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
    solution.scale = lambda X, low, high: X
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
