import numpy as np


def harbour_feed():
    """Return the sample feed: every record the harbour station sent, in the order it sent them."""
    return [
        {"day": "2026-10-01", "morning": {"wind_kmh": 18.0, "wave_m": 0.6, "visibility_km": 12.0}},
        {"day": "2026-10-02", "morning": {"wind_kmh": 52.0, "wave_m": 2.8, "visibility_km": 6.0}},
        {"day": "2026-10-04", "morning": {"wind_kmh": 30.0, "wave_m": 1.4}},
        {"day": "2026-10-03", "morning": {"wind_kmh": 9.0, "wave_m": 0.3, "visibility_km": 20}},
        {"day": "2026-10-05", "morning": {"wind_kmh": 44.0, "wave_m": 2.1, "visibility_km": 0.4}},
        {"day": "2026-10-02", "morning": {"wind_kmh": 25.0, "wave_m": 2.8, "visibility_km": 6.0}},
        {"day": "2026-10-06", "morning": {"wind_kmh": 61.0, "wave_m": 31.0, "visibility_km": 9.0}},
        {"day": "2026-10-07", "morning": {"wind_kmh": 12.0, "wave_m": 0.5, "visibility_km": 15.0}},
        {"day": "2026-10-08", "morning": {"wind_kmh": None, "wave_m": 99.0, "visibility_km": 3.0}},
        {"day": "2026-10-09", "morning": {"wind_kmh": 38.0, "wave_m": 1.9, "visibility_km": 7.5}},
        {"day": "2026-10-10", "morning": {"wind_kmh": 170.0, "visibility_km": 5.0}},
        {"day": "2026-10-04", "morning": {"wind_kmh": 33.0, "wave_m": 1.5, "visibility_km": 10.0}},
        {"day": "2026-10-11"},
        {"day": "2026-10-12", "morning": {"wind_kmh": 70.0, "wave_m": 3.6, "visibility_km": 2.0}},
        {"day": "2026-10-13", "morning": {"wind_kmh": 22.0, "wave_m": 0.9, "visibility_km": 18.0}},
        {"day": "2026-10-14", "morning": {"wind_kmh": 47.0, "wave_m": 2.5, "visibility_km": 4.0}},
        {"day": "2026-10-15", "morning": {"wind_kmh": 5.0, "wave_m": 0.2, "visibility_km": 25.0}},
        {"day": "2026-10-07", "morning": {"wind_kmh": 14.0, "wave_m": 0.5, "visibility_km": 15.0}},
    ]


def harbour_log():
    """Return the harbour log: whether the first crossing of each day was cancelled."""
    return [
        {"day": "2026-10-05", "cancelled": True},
        {"day": "2026-10-01", "cancelled": False},
        {"day": "2026-10-02", "cancelled": True},
        {"day": "2026-10-03", "cancelled": False},
        {"day": "2026-10-06", "cancelled": True},
        {"day": "2026-10-09", "cancelled": False},
        {"day": "2026-10-04", "cancelled": False},
        {"day": "2026-10-12", "cancelled": True},
        {"day": "2026-10-14", "cancelled": True},
        {"day": "2026-10-13", "cancelled": False},
        {"day": "2026-10-15", "cancelled": False},
    ]


FIELDS = ["wind_kmh", "wave_m", "visibility_km"]
LIMITS = {"wind_kmh": (0, 150), "wave_m": (0, 12), "visibility_km": (0, 50)}


def problem(record):
    """Return what is wrong with a record, as text, or None when nothing is."""
    evening = record.get("morning", {})
    for field in FIELDS:
        if evening.get(field) is None:
            return f"{field} missing"
    for field in FIELDS:
        low, high = LIMITS[field]
        if evening[field] < low or evening[field] > high:
            return f"{field} must be {low} to {high}"
    return None


def problem_counts(feed):
    """Return a dictionary of problem to how many records have it, in the order first met."""
    counts = {}
    for record in feed:
        found = problem(record)
        if found is not None:
            counts[found] = counts.get(found, 0) + 1
    return counts


def first_good(feed):
    """Return one night for each date: the last good record sent for it, flattened, in date order."""
    by_date = {}
    for record in feed:
        if problem(record) is None:
            night = {"day": record["day"]}
            for field in FIELDS:
                night[field] = float(record["morning"][field])
            by_date[record["day"]] = night
    return [by_date[date] for date in sorted(by_date)]


def join_log(nights, notes):
    """Return (dates, X, y) for the nights that have a note, in the nights' order."""
    frost = {note["day"]: note["cancelled"] for note in notes}
    dates = []
    rows = []
    labels = []
    for night in nights:
        if night["day"] in frost:
            dates.append(night["day"])
            rows.append([night[field] for field in FIELDS])
            labels.append(int(frost[night["day"]]))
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
    dates, X, y = join_log(first_good(feed), notes)
    train, val, test = split_rows(len(y), seed)
    mean, spread = fit_scaler(X[train])
    return {
        "X_train": scale(X[train], mean, spread),
        "y_train": y[train],
        "X_val": scale(X[val], mean, spread),
        "y_val": y[val],
        "X_test": scale(X[test], mean, spread),
        "y_test": y[test],
        "low": mean,
        "high": spread,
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
    print("crossings: all checks passed")


def main():
    """Clean the sample feed, join it to the log, and print what a model would be given."""
    feed = harbour_feed()
    log = harbour_log()
    print(f"Records: {len(feed)}")
    counts = problem_counts(feed)
    for found in counts:
        print(f"Problem: {found}, {counts[found]}")
    mornings = first_good(feed)
    days, X, y = join_log(mornings, log)
    print(f"Good mornings: {len(mornings)}, in the log: {len(days)}")
    print(f"Newest: {days[0]}, oldest: {days[-1]}")
    data = prepare(feed, log, seed=4)
    n_train = len(data["y_train"])
    print(f"Train {n_train}, validation {len(data['y_val'])}, test {len(data['y_test'])}")
    print(f"Cancelled on {int(data['y_train'].sum())} of the {n_train} training mornings")
    print("Training lows:", data["low"].tolist())
    print("Training highs:", data["high"].tolist())
    print("First test morning:", np.round(data["X_test"][0], 2).tolist())


if __name__ == "__main__":
    test_scale()
    main()
