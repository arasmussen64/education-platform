import heapq

import numpy as np


def sample_nights():
    """Return a few nights that have already been cleaned, oldest first."""
    return [
        {"date": "2026-03-01", "temp_c": 6.5, "humidity": 82.0, "wind_kmh": 14.0, "cloud": 0.9},
        {"date": "2026-03-02", "temp_c": 2.0, "humidity": 55.0, "wind_kmh": 3.0, "cloud": 0.1},
        {"date": "2026-03-04", "temp_c": 9.0, "humidity": 90.0, "wind_kmh": 22.0, "cloud": 1.0},
        {"date": "2026-03-06", "temp_c": 2.5, "humidity": 60.0, "wind_kmh": 2.0, "cloud": 0.0},
        {"date": "2026-03-07", "temp_c": 0.5, "humidity": 48.0, "wind_kmh": 5.0, "cloud": 0.2},
        {"date": "2026-03-09", "temp_c": 5.0, "humidity": 66.0, "wind_kmh": 11.0, "cloud": 0.6},
        {"date": "2026-03-11", "temp_c": 3.5, "humidity": 58.0, "wind_kmh": 1.0, "cloud": 0.7},
        {"date": "2026-03-12", "temp_c": -1.0, "humidity": 64.0, "wind_kmh": 7.0, "cloud": 0.5},
    ]


def coldest_and_warmest(nights):
    """Return the lowest and the highest evening temperature, as a pair."""
    temps = [night["temp_c"] for night in nights]
    return min(temps), max(temps)


def departures(X):
    """Return a new array: every column of X with that column's mean taken away. X itself is left as it was."""
    centred = X[:]
    centred -= X.mean(axis=0)
    return centred


def most_alike(X, tonight, k):
    """Return the row numbers of the k nights nearest to tonight (straight-line distance), nearest first."""
    heap = []
    for i in range(len(X)):
        distance = float(np.sqrt(np.sum((X[i] - tonight) ** 2)))
        heapq.heappush(heap, (-distance, i))
        if len(heap) > k:
            heapq.heappop(heap)
    nearest_first = sorted(heap, reverse=True)
    return [i for distance, i in nearest_first]


def mean_humidity(stored):
    """Return the mean of the humidity readings, which the station stores as 8-bit whole numbers, as a float."""
    total = 0
    for value in stored:
        total = total + int(value)
    return float(total / len(stored))


def main():
    """Print what the tools say about the sample nights."""
    nights = sample_nights()
    X = np.array([[night["temp_c"], night["humidity"], night["wind_kmh"], night["cloud"]] for night in nights])
    print(f"Nights: {len(nights)}")
    low, high = coldest_and_warmest(nights)
    print(f"Coldest evening: {low} C, warmest: {high} C")
    away = departures(X)
    print(f"The last night was {-away[-1, 0]:.1f} C colder than usual")
    print(f"A usual evening: {X[:, 0].mean():.1f} C")
    alike = most_alike(away[:-1], away[-1], 3)
    print("Most like the last night:", ", ".join(nights[i]["date"] for i in alike))
    stored = np.array([night["humidity"] for night in nights], dtype=np.int8)
    print(f"Mean humidity: {mean_humidity(stored):.1f}")


if __name__ == "__main__":
    main()
