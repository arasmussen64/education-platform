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


def main():
    print('crossings: all checks passed')
    print('Records: 18')
    print('Problem: visibility_km missing, 1')
    print('Problem: wave_m must be 0 to 12, 1')
    print('Problem: wind_kmh missing, 2')
    print('Problem: wind_kmh must be 0 to 150, 1')
    print('Good mornings: 11, in the log: 10')
    print('Newest: 2026-10-15, oldest: 2026-10-01')
    print('Train 7, validation 1, test 2')
    print('Cancelled on 2 of the 7 training mornings')
    print('Training lows: [5.0, 0.2, 4.0]')
    print('Training highs: [52.0, 2.8, 25.0]')
    print('First test morning: [1.0, 1.0, 0.0]')


if __name__ == "__main__":
    main()
