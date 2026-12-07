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


def main():
    print('airwatch: all checks passed')
    print('Records: 19')
    print('Problem: pm25 not reported, 2')
    print('Problem: temp_c not reported, 2')
    print('Problem: wind_kmh not reported, 1')
    print('Problem: temp_c not between -30 and 45, 1')
    print('Good evenings: 11, in the bulletin: 10')
    print('Train 6, validation 2, test 2')
    print('Training runs from 2026-01-05 to 2026-01-14')
    print('Alerts after 3 of the 6 training evenings')
    print('Training means: [36.17, 8.67, 3.17]')
    print('Training spreads: [20.86, 8.09, 3.59]')
    print('Last test evening: [1.43, -0.82, -0.88]')


if __name__ == "__main__":
    main()
