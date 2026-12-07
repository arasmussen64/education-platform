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


READINGS = ["wind_kmh", "wave_m", "visibility_km"]
TOP = {"wind_kmh": 150, "wave_m": 12, "visibility_km": 50}


def problem(record):
    """Return what is wrong with a record, as text, or None when nothing is."""
    morning = record.get("morning", {})
    for name in READINGS:
        if morning.get(name) is None:
            return f"{name} missing"
    for name in READINGS:
        if morning[name] < 0 or morning[name] > TOP[name]:
            return f"{name} must be 0 to {TOP[name]}"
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
    """Return one morning for each day: the first good record sent for it, flattened, newest day first."""
    by_day = {}
    for record in feed:
        if problem(record) is None and record["day"] not in by_day:
            morning = {"day": record["day"]}
            for name in READINGS:
                morning[name] = float(record["morning"][name])
            by_day[record["day"]] = morning
    return [by_day[day] for day in sorted(by_day, reverse=True)]


def join_log(mornings, log):
    """Return (days, X, y) for the mornings that have a log entry, in the mornings' order."""
    cancelled = {entry["day"]: entry["cancelled"] for entry in log}
    days = []
    rows = []
    labels = []
    for morning in mornings:
        if morning["day"] in cancelled:
            days.append(morning["day"])
            rows.append([morning[name] for name in READINGS])
            labels.append(int(cancelled[morning["day"]]))
    X = np.array(rows, dtype=float).reshape(len(rows), len(READINGS))
    return days, X, np.array(labels, dtype=int)


def split_rows(n, seed):
    """Return the row numbers 0 to n - 1, shuffled by the seed, as three arrays: train, validation, test."""
    order = np.random.default_rng(seed).permutation(n)
    n_train = n * 7 // 10
    n_val = (n - n_train) // 2
    return order[:n_train], order[n_train : n_train + n_val], order[n_train + n_val :]


def fit_scaler(X):
    """Return each column's smallest and largest value, as two arrays."""
    return X.min(axis=0), X.max(axis=0)


def scale(X, low, high):
    """Return a new array: X with low at 0 and high at 1, nothing below 0 or above 1. A column with no width becomes zeros."""
    width = high - low
    safe = np.where(width == 0, 1.0, width)
    return np.where(width == 0, 0.0, np.clip((X - low) / safe, 0.0, 1.0))


def prepare(feed, log, seed):
    """Return the three splits as a dictionary, scaled by the training rows' smallest and largest values."""
    days, X, y = join_log(first_good(feed), log)
    train, val, test = split_rows(len(y), seed)
    low, high = fit_scaler(X[train])
    return {
        "X_train": scale(X[train], low, high),
        "y_train": y[train],
        "X_val": scale(X[val], low, high),
        "y_val": y[val],
        "X_test": scale(X[test], low, high),
        "y_test": y[test],
        "low": low,
        "high": high,
    }


def test_scale():
    """Check fit_scaler and scale on columns worked out by hand."""
    X = np.array([[1.0, 5.0], [3.0, 5.0], [2.0, 5.0]])
    low, high = fit_scaler(X)
    assert low.tolist() == [1.0, 5.0]
    assert high.tolist() == [3.0, 5.0]
    assert scale(X, low, high).tolist() == [[0.0, 0.0], [1.0, 0.0], [0.5, 0.0]]
    assert scale(np.array([[4.0, 6.0], [0.0, 4.0]]), low, high).tolist() == [[1.0, 0.0], [0.0, 0.0]]
    assert X.tolist() == [[1.0, 5.0], [3.0, 5.0], [2.0, 5.0]]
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
