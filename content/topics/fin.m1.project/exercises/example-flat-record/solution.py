# The spec: a rented flat's record has one dictionary for each quarter, oldest
# first: what the flat was valued at when the quarter ended, the rent that
# came in during it, and the repairs paid for during it. A quarter's return is
# what the owner really got: the new value, plus the rent, less the repairs,
# compared with the value a quarter earlier. A year's return is its quarters,
# chained. Every figure is made up.
#
# Examples, worked out before the code:
#   value 200,000 -> 204,000, nothing else:          204 / 200 - 1 = +2%
#   value 200,000 -> 204,000, rent 2,000:            206 / 200 - 1 = +3%
#   value 200,000 -> 204,000, rent 2,000, repairs 6,000: 200 / 200 - 1 = 0%
#   returns +10% then -10% turn 100 into 110 and then 99


def sample_record():
    """Return the flat's quarter-end records, oldest first."""
    return [
        {"quarter": "2023-Q4", "value": 180000, "rent": 0, "repairs": 0},
        {"quarter": "2024-Q1", "value": 181500, "rent": 2400, "repairs": 0},
        {"quarter": "2024-Q2", "value": 184000, "rent": 2400, "repairs": 300},
        {"quarter": "2024-Q3", "value": 183000, "rent": 2400, "repairs": 4100},
        {"quarter": "2024-Q4", "value": 186500, "rent": 2500, "repairs": 0},
        {"quarter": "2025-Q1", "value": 185000, "rent": 2500, "repairs": 150},
        {"quarter": "2025-Q2", "value": 189000, "rent": 2500, "repairs": 0},
    ]


def quarterly_returns(record):
    """Return each quarter's return for the owner, one for every entry after the first."""
    returns = []
    for i in range(1, len(record)):
        now = record[i]
        before = record[i - 1]
        got = now["value"] + now["rent"] - now["repairs"]
        returns.append(got / before["value"] - 1)
    return returns


def growth_of(amount, returns):
    """Return what `amount` is worth at the start and after each return, as a list."""
    values = [amount]
    for r in returns:
        values.append(values[-1] * (1 + r))
    return values


def returns_by_year(record):
    """Return a dictionary of year to that year's return, its quarters chained."""
    returns = quarterly_returns(record)
    by_year = {}
    for i in range(len(returns)):
        # The return at position i was earned in the quarter of entry i + 1.
        year = record[i + 1]["quarter"][:4]
        if year not in by_year:
            by_year[year] = 0.0
        by_year[year] = (1 + by_year[year]) * (1 + returns[i]) - 1
    return by_year


def test_quarterly_returns():
    start = {"quarter": "2030-Q1", "value": 200000, "rent": 0, "repairs": 0}
    plain = [start, {"quarter": "2030-Q2", "value": 204000, "rent": 0, "repairs": 0}]
    assert round(quarterly_returns(plain)[0], 6) == 0.02
    rented = [start, {"quarter": "2030-Q2", "value": 204000, "rent": 2000, "repairs": 0}]
    assert round(quarterly_returns(rented)[0], 6) == 0.03
    mended = [start, {"quarter": "2030-Q2", "value": 204000, "rent": 2000, "repairs": 6000}]
    assert round(quarterly_returns(mended)[0], 6) == 0.0
    assert round(growth_of(100, [0.1, -0.1])[1], 6) == 110
    assert round(growth_of(100, [0.1, -0.1])[2], 6) == 99
    print("flat: all checks passed")


def main():
    """Print what the flat's record says once rent and repairs are counted."""
    record = sample_record()
    first = record[0]
    last = record[-1]
    print(f"The flat, {first['quarter']} to {last['quarter']}")
    by_value = last["value"] / first["value"] - 1
    print(f"By its value alone: {by_value:+.1%}")
    by_year = returns_by_year(record)
    for year in by_year:
        print(f"{year}: {by_year[year]:+.1%}")
    values = growth_of(first["value"], quarterly_returns(record))
    whole = values[-1] / values[0] - 1
    print(f"With rent and repairs: {whole:+.1%}")


if __name__ == "__main__":
    test_quarterly_returns()
    main()
