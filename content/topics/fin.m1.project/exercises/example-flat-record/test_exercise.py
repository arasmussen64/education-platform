from checks import function, run


def test_program():
    """Run directly, the tests pass and the program prints the five lines about the flat."""
    assert run() == (
        "flat: all checks passed\n"
        "The flat, 2023-Q4 to 2025-Q2\n"
        "By its value alone: +5.0%\n"
        "2024: +6.6%\n"
        "2025: +4.0%\n"
        "With rent and repairs: +10.9%\n"
    )


def test_pieces():
    """quarterly_returns counts rent and repairs and leaves the record alone; returns_by_year chains each year's quarters."""
    record = [
        {"quarter": "2030-Q4", "value": 200000, "rent": 0, "repairs": 0},
        {"quarter": "2031-Q1", "value": 204000, "rent": 2000, "repairs": 6000},
        {"quarter": "2031-Q2", "value": 219920, "rent": 2000, "repairs": 1600},
    ]
    same = [dict(entry) for entry in record]
    got = function("quarterly_returns")(record)
    assert [round(r, 6) for r in got] == [0.0, 0.08]
    assert record == same
    by_year = function("returns_by_year")(record)
    assert list(by_year) == ["2031"] and round(by_year["2031"], 6) == 0.08
    assert [round(v, 6) for v in function("growth_of")(100, [0.1, -0.1])] == [100, 110, 99]
