import numpy as np

# The spec. A bike dock reports every evening: how many bikes it holds (0 to 20),
# the temperature in C (-30 to 45) and the day's rain in mm (0 to 300). A reading
# that is missing or None, or outside its range, makes the report bad; the first
# such reading, in that order, names the problem. Each morning a log says whether
# the dock was empty at 8. Examples, written before any code:
#   bikes 7, temp_c 14.5, rain_mm 0.0   -> good
#   no bikes key                         -> "bikes missing"
#   bikes 25, and no rain_mm             -> "bikes must be 0 to 20" (bikes comes first)
#   a day sent twice, both good          -> the later report counts
#   a day with a report and no log entry -> left out of the table


def dock_feed():
    """Return the sample feed: the dock's reports, in the order they were sent."""
    return [
        {"day": "2026-05-04", "report": {"bikes": 7, "temp_c": 14.5, "rain_mm": 0.0}},
        {"day": "2026-05-05", "report": {"bikes": 2, "temp_c": 19.0, "rain_mm": 0.0}},
        {"day": "2026-05-06", "report": {"temp_c": 12.0, "rain_mm": 6.5}},
        {"day": "2026-05-08", "report": {"bikes": 12, "temp_c": 9.5, "rain_mm": 14.0}},
        {"day": "2026-05-07", "report": {"bikes": 25, "temp_c": 16.0}},
        {"day": "2026-05-05", "report": {"bikes": 3, "temp_c": 19.0, "rain_mm": 0.0}},
        {"day": "2026-05-09", "report": {"bikes": 1, "temp_c": 21.5, "rain_mm": 0.0}},
        {"day": "2026-05-10", "report": {"bikes": 9, "temp_c": 13.0, "rain_mm": None}},
        {"day": "2026-05-11", "report": {"bikes": 5, "temp_c": 17.5, "rain_mm": 1.0}},
    ]


def morning_log():
    """Return the morning log: whether the dock was empty at 8 on the day after each report."""
    return [
        {"day": "2026-05-05", "empty": True},
        {"day": "2026-05-04", "empty": False},
        {"day": "2026-05-09", "empty": True},
        {"day": "2026-05-08", "empty": False},
        {"day": "2026-05-06", "empty": False},
    ]


READINGS = ["bikes", "temp_c", "rain_mm"]
RANGES = {"bikes": (0, 20), "temp_c": (-30, 45), "rain_mm": (0, 300)}


def problem(report):
    """Return what is wrong with one report, as text, or None when nothing is."""
    values = report.get("report", {})
    for name in READINGS:
        low, high = RANGES[name]
        if values.get(name) is None:
            return f"{name} missing"
        if values[name] < low or values[name] > high:
            return f"{name} must be {low} to {high}"
    return None


def latest_good(feed):
    """Return one flat evening for each day: its last good report, in day order."""
    by_day = {}
    for report in feed:
        if problem(report) is None:
            evening = {"day": report["day"]}
            for name in READINGS:
                evening[name] = float(report["report"][name])
            by_day[report["day"]] = evening
    return [by_day[day] for day in sorted(by_day)]


def join_log(evenings, log):
    """Return (days, X, y) for the evenings that have a log entry, in the evenings' order."""
    empty = {entry["day"]: entry["empty"] for entry in log}
    days = []
    rows = []
    labels = []
    for evening in evenings:
        if evening["day"] in empty:
            days.append(evening["day"])
            rows.append([evening[name] for name in READINGS])
            labels.append(int(empty[evening["day"]]))
    X = np.array(rows, dtype=float).reshape(len(rows), len(READINGS))
    return days, X, np.array(labels, dtype=int)


def fit_scaler(X):
    """Return each column's mean and its spread (standard deviation)."""
    return X.mean(axis=0), X.std(axis=0)


def scale(X, mean, spread):
    """Return a new array: X in standard units. A column whose spread is 0 becomes zeros."""
    safe = np.where(spread == 0, 1.0, spread)
    return np.where(spread == 0, 0.0, (X - mean) / safe)


def prepare(feed, log, seed):
    """Return the training and the held-out rows, both scaled by the training rows' mean and spread."""
    days, X, y = join_log(latest_good(feed), log)
    order = np.random.default_rng(seed).permutation(len(y))
    train, held_out = order[: len(y) // 2], order[len(y) // 2 :]
    mean, spread = fit_scaler(X[train])
    return scale(X[train], mean, spread), y[train], scale(X[held_out], mean, spread), y[held_out]


def test_pieces():
    """Check the pieces against the examples in the spec."""
    good = {"day": "2026-05-04", "report": {"bikes": 7, "temp_c": 14.5, "rain_mm": 0.0}}
    assert problem(good) is None
    assert problem({"day": "2026-05-04", "report": {"temp_c": 14.5, "rain_mm": 0.0}}) == "bikes missing"
    assert problem({"day": "2026-05-04", "report": {"bikes": 25, "temp_c": 14.5}}) == "bikes must be 0 to 20"
    X = np.array([[1.0, 5.0], [3.0, 5.0]])
    mean, spread = fit_scaler(X)
    assert scale(X, mean, spread).tolist() == [[-1.0, 0.0], [1.0, 0.0]]
    assert X.tolist() == [[1.0, 5.0], [3.0, 5.0]]
    print("docks: all checks passed")


def main():
    """Clean the sample feed, join it to the log, and print the table a model would be given."""
    feed = dock_feed()
    for report in feed:
        found = problem(report)
        if found is not None:
            print(f"{report['day']}: {found}")
    days, X, y = join_log(latest_good(feed), morning_log())
    print("Days:", ", ".join(days))
    print("Bikes that evening:", X[:, 0].tolist())
    print("Empty next morning:", y.tolist())
    X_train, y_train, X_held, y_held = prepare(feed, morning_log(), seed=1)
    print("Training rows, in standard units:", np.round(X_train, 2).tolist())
    print("Held-out rows, by the same scaler:", np.round(X_held, 2).tolist())


if __name__ == "__main__":
    test_pieces()
    main()
