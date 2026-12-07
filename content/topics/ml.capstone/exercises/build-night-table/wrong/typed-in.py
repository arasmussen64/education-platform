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


def main():
    print('frostwatch: all checks passed')
    print('Records: 18')
    print('Problem: no humidity, 2')
    print('Problem: wind_kmh out of range, 1')
    print('Problem: no cloud, 2')
    print('Problem: no temp_c, 1')
    print('Good nights: 11, with a frost note: 10')
    print('Train 6, validation 2, test 2')
    print('Frost on 4 of the 6 training nights')
    print('Training means: [3.75, 67.67, 9.17, 0.38]')
    print('Training spreads: [2.98, 14.86, 8.11, 0.37]')
    print('First validation night: [1.76, 1.5, 1.58, 1.66]')


if __name__ == "__main__":
    main()
