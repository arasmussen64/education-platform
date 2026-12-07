import numpy as np

from checks import function, run

PROGRAM = (
    "Nights: 8\n"
    "Coldest evening: -1.0 C, warmest: 9.0 C\n"
    "The last night was 4.5 C colder than usual\n"
    "A usual evening: 3.5 C\n"
    "Most like the last night: 2026-03-06, 2026-03-09, 2026-03-11\n"
    "Mean humidity: 65.4\n"
)


def night(date, temp_c):
    return {"date": date, "temp_c": temp_c, "humidity": 60.0, "wind_kmh": 5.0, "cloud": 0.5}


def call(name, *args):
    """Call the learner's function, turning a crash into a failed test that says what happened."""
    try:
        with np.errstate(all="ignore"):
            return function(name)(*args)
    except AssertionError:
        raise
    except Exception as error:
        raise AssertionError(f"{name} stopped with {type(error).__name__}: {error}") from None


def test_coldest_and_warmest():
    """coldest_and_warmest gives (-3.0, 11.5) for four evenings of 4.0, -3.0, 11.5 and 0.5 C, and (2.0, 2.0) for a single evening of 2.0 C."""
    nights = [night("2026-01-01", 4.0), night("2026-01-02", -3.0), night("2026-01-03", 11.5), night("2026-01-04", 0.5)]
    got = call("coldest_and_warmest", nights)
    assert tuple(got) == (-3.0, 11.5), f"coldest_and_warmest gave {got!r} for evenings of 4.0, -3.0, 11.5 and 0.5"
    got = call("coldest_and_warmest", [night("2026-01-01", 2.0)])
    assert tuple(got) == (2.0, 2.0), f"coldest_and_warmest gave {got!r} for one evening of 2.0"


def test_departures():
    """departures gives [[-1, -10], [1, 10]] for [[1, 10], [3, 30]], and the array it was handed still reads [[1, 10], [3, 30]] afterwards."""
    X = np.array([[1.0, 10.0], [3.0, 30.0]])
    got = call("departures", X)
    assert np.shape(got) == (2, 2) and np.allclose(got, [[-1.0, -10.0], [1.0, 10.0]]), (
        f"departures gave {np.asarray(got).tolist()!r} for [[1, 10], [3, 30]]"
    )
    assert X.tolist() == [[1.0, 10.0], [3.0, 30.0]], f"after departures(X), X read {X.tolist()!r}, not [[1, 10], [3, 30]]"
    X = np.array([[2.0, 0.0, 5.0], [4.0, 0.0, 5.0], [9.0, 3.0, 5.0]])
    got = call("departures", X)
    assert np.shape(got) == (3, 3) and np.allclose(got, [[-3.0, -1.0, 0.0], [-1.0, -1.0, 0.0], [4.0, 2.0, 0.0]]), (
        f"departures gave {np.asarray(got).tolist()!r} for three rows of three columns"
    )


def test_most_alike():
    """most_alike gives [2, 0] for the two rows nearest to (0, 0) among (1, 0), (5, 5), (0, 0.5) and (-3, 4); [2] for the one nearest; and all four rows, nearest first, when k is 4."""
    X = np.array([[1.0, 0.0], [5.0, 5.0], [0.0, 0.5], [-3.0, 4.0]])
    tonight = np.array([0.0, 0.0])
    got = call("most_alike", X, tonight, 2)
    assert list(got) == [2, 0], f"most_alike gave {list(got)!r} for the 2 rows nearest to (0, 0), not [2, 0]"
    got = call("most_alike", X, tonight, 1)
    assert list(got) == [2], f"most_alike gave {list(got)!r} for the 1 row nearest to (0, 0), not [2]"
    got = call("most_alike", X, tonight, 4)
    assert list(got) == [2, 0, 3, 1], f"most_alike gave {list(got)!r} for all 4 rows, not [2, 0, 3, 1]"
    got = call("most_alike", X, np.array([5.0, 4.0]), 2)
    assert list(got) == [1, 0], f"most_alike gave {list(got)!r} for the 2 rows nearest to (5, 4), not [1, 0]"


def test_mean_humidity():
    """mean_humidity gives 85.0 for the 8-bit readings 100, 90, 80 and 70; 50.0 for a single reading of 50; and 225.0 for the unsigned 8-bit readings 200 and 250."""
    got = call("mean_humidity", np.array([100, 90, 80, 70], dtype=np.int8))
    assert got == 85.0, f"mean_humidity gave {got!r} for the 8-bit readings 100, 90, 80 and 70"
    got = call("mean_humidity", np.array([50], dtype=np.int8))
    assert got == 50.0, f"mean_humidity gave {got!r} for a single reading of 50"
    got = call("mean_humidity", np.array([200, 250], dtype=np.uint8))
    assert got == 225.0, f"mean_humidity gave {got!r} for the unsigned 8-bit readings 200 and 250"


def test_program():
    """Run directly, the file prints the six lines about the sample nights."""
    printed = run()
    assert printed == PROGRAM, "The program printed:\n" + printed
