import numpy as np


def monitor_feed():
    """Return the sample feed: every record the rooftop monitor sent, in the order it sent them."""
    return [
        {"date": "2026-01-05", "evening": {"pm25": 18.0, "wind_kmh": 14.0, "temp_c": 6.5}},
        {"date": "2026-01-06", "evening": {"pm25": 41.0, "wind_kmh": 3.0, "temp_c": 1.0}},
        {"date": "2026-01-07", "evening": {"pm25": "off", "wind_kmh": 5.0, "temp_c": 2.0}},
        {"date": "2026-01-08", "evening": {"pm25": 12.0, "wind_kmh": 22.0, "temp_c": 8.0}},
        {"date": "2026-01-10", "evening": {"pm25": 55.0, "wind_kmh": 2.0, "temp_c": -1.0}},
        {"date": "2026-01-09", "evening": {"pm25": 30.0, "wind_kmh": 6.0, "temp_c": 3.5}},
        {"date": "2026-01-06", "evening": {"pm25": 44.0, "wind_kmh": 3.0, "temp_c": 1.0}},
        {"date": "2026-01-11", "evening": {"pm25": 72.0, "wind_kmh": 1.0}},
        {"date": "2026-01-12", "evening": {"pm25": 25.0, "wind_kmh": 9.0, "temp_c": 4.0}},
        {"date": "2026-01-13", "evening": {"pm25": 900.0, "wind_kmh": "off", "temp_c": 5.0}},
        {"date": "2026-01-14", "evening": {"pm25": 63.0, "wind_kmh": 2.0, "temp_c": 0.5}},
        {"date": "2026-01-09", "evening": {"pm25": 30.0, "wind_kmh": 6.0, "temp_c": 99.0}},
        {"date": "2026-01-15"},
        {"date": "2026-01-16", "evening": {"pm25": 15.0, "wind_kmh": 18.0, "temp_c": 7.0}},
        {"date": "2026-01-17", "evening": {"pm25": 48.0, "wind_kmh": 4.0, "temp_c": None}},
        {"date": "2026-01-18", "evening": {"pm25": 58.0, "wind_kmh": 3.0, "temp_c": 1.5}},
        {"date": "2026-01-20", "evening": {"pm25": 35.0, "wind_kmh": 7.0, "temp_c": 3.0}},
        {"date": "2026-01-19", "evening": {"pm25": 21.0, "wind_kmh": 12.0, "temp_c": 5.5}},
        {"date": "2026-01-21", "evening": {"pm25": 66.0, "wind_kmh": 2.0, "temp_c": 0.0}},
    ]


def city_bulletin():
    """Return the city's bulletin: whether a smog alert was called on the day after each date."""
    return [
        {"date": "2026-01-06", "alert": True},
        {"date": "2026-01-05", "alert": False},
        {"date": "2026-01-08", "alert": False},
        {"date": "2026-01-10", "alert": True},
        {"date": "2026-01-09", "alert": False},
        {"date": "2026-01-12", "alert": False},
        {"date": "2026-01-14", "alert": True},
        {"date": "2026-01-18", "alert": True},
        {"date": "2026-01-19", "alert": False},
        {"date": "2026-01-21", "alert": True},
        {"date": "2026-01-20", "alert": False},
    ]


READINGS = ["pm25", "wind_kmh", "temp_c"]
RANGES = {"pm25": (0, 500), "wind_kmh": (0, 150), "temp_c": (-30, 45)}


def problem(record):
    """Return what is wrong with a record, as text, or None when nothing is."""
    evening = record.get("evening", {})
    for name in READINGS:
        if evening.get(name) is None or evening[name] == "off":
            return f"{name} not reported"
    for name in READINGS:
        low, high = RANGES[name]
        if evening[name] < low or evening[name] > high:
            return f"{name} not between {low} and {high}"
    return None


def problem_counts(feed):
    """Return a dictionary of problem to how many records have it, in the order first met."""
    counts = {}
    for record in feed:
        found = problem(record)
        if found is not None:
            counts[found] = counts.get(found, 0) + 1
    return counts


def last_sent(feed):
    """Return one evening for each date whose last record is good, flattened, in date order."""
    last = {}
    for record in feed:
        if record["date"] not in last:
            last[record["date"]] = record
    evenings = []
    for date in sorted(last):
        if problem(last[date]) is None:
            evening = {"date": date}
            for name in READINGS:
                evening[name] = float(last[date]["evening"][name])
            evenings.append(evening)
    return evenings


def join_bulletin(evenings, bulletin):
    """Return (dates, X, y) for the evenings the bulletin has an entry for, in the evenings' order."""
    alert = {entry["date"]: entry["alert"] for entry in bulletin}
    dates = []
    rows = []
    labels = []
    for evening in evenings:
        if evening["date"] in alert:
            dates.append(evening["date"])
            rows.append([evening[name] for name in READINGS])
            labels.append(int(alert[evening["date"]]))
    X = np.array(rows, dtype=float).reshape(len(rows), len(READINGS))
    return dates, X, np.array(labels, dtype=int)


def split_rows(n):
    """Return the row numbers 0 to n - 1 in order, as three arrays: the earliest for training, then validation, then the test."""
    order = np.arange(n)
    n_train = n * 6 // 10
    n_val = n * 2 // 10
    return order[:n_train], order[n_train : n_train + n_val], order[n_train + n_val :]


def fit_scaler(X):
    """Return each column's mean and its sample standard deviation, as two arrays."""
    return X.mean(axis=0), X.std(axis=0, ddof=1)


def scale(X, mean, spread):
    """Return a new array: X in standard units. A column whose spread is 0 becomes zeros."""
    safe = np.where(spread == 0, 1.0, spread)
    return np.where(spread == 0, 0.0, (X - mean) / safe)


def prepare(feed, bulletin):
    """Return the three splits as a dictionary, scaled by the training rows' mean and spread."""
    dates, X, y = join_bulletin(last_sent(feed), bulletin)
    train, val, test = split_rows(len(y))
    mean, spread = fit_scaler(X[train])
    return {
        "X_train": scale(X[train], mean, spread),
        "y_train": y[train],
        "X_val": scale(X[val], mean, spread),
        "y_val": y[val],
        "X_test": scale(X[test], mean, spread),
        "y_test": y[test],
        "mean": mean,
        "spread": spread,
    }


def test_scale():
    """Check fit_scaler and scale on columns worked out by hand."""
    X = np.array([[1.0, 5.0], [3.0, 5.0], [5.0, 5.0]])
    mean, spread = fit_scaler(X)
    assert mean.tolist() == [3.0, 5.0]
    assert spread.tolist() == [2.0, 0.0]
    assert scale(X, mean, spread).tolist() == [[-1.0, 0.0], [0.0, 0.0], [1.0, 0.0]]
    assert scale(np.array([[7.0, 6.0]]), mean, spread).tolist() == [[2.0, 0.0]]
    assert X.tolist() == [[1.0, 5.0], [3.0, 5.0], [5.0, 5.0]]
    print("airwatch: all checks passed")


def main():
    """Clean the sample feed, join it to the bulletin, and print what a model would be given."""
    feed = monitor_feed()
    bulletin = city_bulletin()
    print(f"Records: {len(feed)}")
    counts = problem_counts(feed)
    for found in counts:
        print(f"Problem: {found}, {counts[found]}")
    evenings = last_sent(feed)
    dates, X, y = join_bulletin(evenings, bulletin)
    print(f"Good evenings: {len(evenings)}, in the bulletin: {len(dates)}")
    data = prepare(feed, bulletin)
    n_train = len(data["y_train"])
    print(f"Train {n_train}, validation {len(data['y_val'])}, test {len(data['y_test'])}")
    print(f"Training runs from {dates[0]} to {dates[n_train - 1]}")
    print(f"Alerts after {int(data['y_train'].sum())} of the {n_train} training evenings")
    print("Training means:", np.round(data["mean"], 2).tolist())
    print("Training spreads:", np.round(data["spread"], 2).tolist())
    print("Last test evening:", np.round(data["X_test"][-1], 2).tolist())


if __name__ == "__main__":
    test_scale()
    main()
