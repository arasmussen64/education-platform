import numpy as np

FIELDS = ["temp_c", "humidity", "wind_kmh", "cloud"]
LIMITS = {"temp_c": (-40, 50), "humidity": (0, 100), "wind_kmh": (0, 200), "cloud": (0, 1)}


def station_feed():
    """Return the sample feed: every record the station sent, in the order it sent them."""
    return [
        {"date": "2026-03-01", "evening": {"temp_c": 6.5, "humidity": 82, "wind_kmh": 14.0, "cloud": 0.9}},
        {"date": "2026-03-02", "evening": {"temp_c": 1.5, "humidity": 55, "wind_kmh": 3.0, "cloud": 0.1}},
        {"date": "2026-03-03", "evening": {"temp_c": 3.0, "wind_kmh": 9.0, "cloud": 0.4}},
        {"date": "2026-03-04", "evening": {"temp_c": 9.0, "humidity": 90, "wind_kmh": 22.0, "cloud": 1.0}},
        {"date": "2026-03-06", "evening": {"temp_c": 2.5, "humidity": 60, "wind_kmh": 2.0, "cloud": 0.0}},
        {"date": "2026-03-05", "evening": {"temp_c": 4.0, "humidity": 71, "wind_kmh": -999, "cloud": 0.3}},
        {"date": "2026-03-07", "evening": {"temp_c": 0.5, "humidity": 48, "wind_kmh": 5.0, "cloud": 0.2}},
        {"date": "2026-03-02", "evening": {"temp_c": 2.0, "humidity": 55, "wind_kmh": 3.0, "cloud": 0.1}},
        {"date": "2026-03-08", "evening": {"temp_c": 7.5, "humidity": 77, "wind_kmh": 18.0, "cloud": None}},
        {"date": "2026-03-09", "evening": {"temp_c": 5.0, "humidity": 66, "wind_kmh": 11.0, "cloud": 0.6}},
        {"date": "2026-03-10"},
        {"date": "2026-03-12", "evening": {"temp_c": -1.0, "humidity": 64, "wind_kmh": 7.0, "cloud": 0.5}},
        {"date": "2026-03-11", "evening": {"temp_c": 3.5, "humidity": 58, "wind_kmh": 1.0, "cloud": 0.7}},
        {"date": "2026-03-07", "evening": {"temp_c": 0.5, "wind_kmh": 5.0, "cloud": 0.2}},
        {"date": "2026-03-13", "evening": {"temp_c": 8.0, "humidity": 93, "wind_kmh": 25.0, "cloud": 0.8}},
        {"date": "2026-03-14", "evening": {"temp_c": 4.5, "humidity": 52, "wind_kmh": 4.0, "cloud": 0.0}},
        {"date": "2026-03-15", "evening": {"temp_c": 61.0, "humidity": 70, "wind_kmh": 8.0}},
        {"date": "2026-03-16", "evening": {"temp_c": 1.0, "humidity": 50, "wind_kmh": 6.0, "cloud": 0.3}},
    ]


def frost_notes():
    """Return the gardener's notebook: whether there was frost on the morning after each date."""
    return [
        {"date": "2026-03-02", "frost": True},
        {"date": "2026-03-01", "frost": False},
        {"date": "2026-03-04", "frost": False},
        {"date": "2026-03-03", "frost": False},
        {"date": "2026-03-06", "frost": True},
        {"date": "2026-03-07", "frost": True},
        {"date": "2026-03-12", "frost": True},
        {"date": "2026-03-11", "frost": False},
        {"date": "2026-03-13", "frost": False},
        {"date": "2026-03-14", "frost": True},
        {"date": "2026-03-16", "frost": True},
    ]


def problem(record):
    """Return what is wrong with a record, as text, or None when nothing is."""
    evening = record.get("evening", {})
    for field in FIELDS:
        if evening.get(field) is None:
            return f"no {field}"
    for field in FIELDS:
        low, high = LIMITS[field]
        if evening[field] < low or evening[field] > high:
            return f"{field} out of range"
    return None


def problem_counts(feed):
    """Return a dictionary of problem to how many records have it, in the order first met."""
    counts = {}
    for record in feed:
        found = problem(record)
        if found is not None:
            counts[found] = counts.get(found, 0) + 1
    return counts


def latest_good(feed):
    """Return one night for each date: the last good record sent for it, flattened, in date order."""
    last = {}
    for record in feed:
        last[record["date"]] = record
    nights = []
    for date in sorted(last):
        record = last[date]
        if problem(record) is None:
            night = {"date": date}
            for field in FIELDS:
                night[field] = float(record["evening"][field])
            nights.append(night)
    return nights


def join_frost(nights, notes):
    """Return (dates, X, y) for the nights that have a note, in the nights' order."""
    frost = {note["date"]: note["frost"] for note in notes}
    dates = []
    rows = []
    labels = []
    for night in nights:
        if night["date"] in frost:
            dates.append(night["date"])
            rows.append([night[field] for field in FIELDS])
            labels.append(int(frost[night["date"]]))
    X = np.array(rows, dtype=float).reshape(len(rows), len(FIELDS))
    return dates, X, np.array(labels, dtype=int)


def split_rows(n, seed):
    """Return the row numbers 0 to n - 1, shuffled by the seed, as three arrays: train, validation, test."""
    order = np.random.default_rng(seed).permutation(n)
    n_train = n * 6 // 10
    n_val = n * 2 // 10
    return order[:n_train], order[n_train : n_train + n_val], order[n_train + n_val :]


def fit_scaler(X):
    """Return each column's mean and its spread (standard deviation), as two arrays."""
    return X.mean(axis=0), X.std(axis=0)


def scale(X, mean, spread):
    """Return a new array: X in standard units. A column whose spread is 0 becomes zeros."""
    safe = np.where(spread == 0, 1.0, spread)
    return np.where(spread == 0, 0.0, (X - mean) / safe)


def prepare(feed, notes, seed):
    """Return the three splits as a dictionary, scaled by the training rows' mean and spread."""
    dates, X, y = join_frost(latest_good(feed), notes)
    train, val, test = split_rows(len(y), seed)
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
    X = np.array([[1.0, 5.0], [3.0, 5.0]])
    mean, spread = fit_scaler(X)
    assert mean.tolist() == [2.0, 5.0]
    assert spread.tolist() == [1.0, 0.0]
    assert scale(X, mean, spread).tolist() == [[-1.0, 0.0], [1.0, 0.0]]
    assert scale(np.array([[4.0, 6.0]]), mean, spread).tolist() == [[2.0, 0.0]]
    assert X.tolist() == [[1.0, 5.0], [3.0, 5.0]]
    print("frostwatch: all checks passed")


def main():
    """Clean the sample feed, join it to the notes, and print what a model would be given."""
    feed = station_feed()
    notes = frost_notes()
    print(f"Records: {len(feed)}")
    counts = problem_counts(feed)
    for found in counts:
        print(f"Problem: {found}, {counts[found]}")
    nights = latest_good(feed)
    dates, X, y = join_frost(nights, notes)
    print(f"Good nights: {len(nights)}, with a frost note: {len(dates)}")
    data = prepare(feed, notes, seed=7)
    n_train = len(data["y_train"])
    print(f"Train {n_train}, validation {len(data['y_val'])}, test {len(data['y_test'])}")
    print(f"Frost on {int(data['y_train'].sum())} of the {n_train} training nights")
    print("Training means:", np.round(data["mean"], 2).tolist())
    print("Training spreads:", np.round(data["spread"], 2).tolist())
    print("First validation night:", np.round(data["X_val"][0], 2).tolist())


if __name__ == "__main__":
    test_scale()
    main()
