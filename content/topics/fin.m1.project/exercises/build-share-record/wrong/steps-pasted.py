# Examples from the spec, worked out before the code:
#   close 50 -> 52, nothing else:           52 / 50 - 1         = +4%
#   close 50 -> 52, dividend 1:             (52 + 1) / 50 - 1   = +6%
#   close 50 -> 26, split 2:                2 * 26 / 50 - 1     = +4%
#   close 50 -> 26, split 2, dividend 0.5:  2 * 26.5 / 50 - 1   = +6%
#   returns +10% then -10% turn 100 into 110 and then 99


def sample_record():
    """Return the company's quarter-end records, newest first. Every price is made up."""
    return [
        {"quarter": "2025-Q4", "price": 9.85, "payout": 0.00, "bonus": 0},
        {"quarter": "2025-Q3", "price": 10.10, "payout": 0.15, "bonus": 0},
        {"quarter": "2025-Q2", "price": 9.20, "payout": 0.00, "bonus": 0},
        {"quarter": "2025-Q1", "price": 9.70, "payout": 0.25, "bonus": 0.5},
        {"quarter": "2024-Q4", "price": 14.10, "payout": 0.20, "bonus": 0},
        {"quarter": "2024-Q3", "price": 12.80, "payout": 0.00, "bonus": 0},
        {"quarter": "2024-Q2", "price": 13.60, "payout": 0.20, "bonus": 0},
        {"quarter": "2024-Q1", "price": 12.90, "payout": 0.00, "bonus": 0},
        {"quarter": "2023-Q4", "price": 12.40, "payout": 0.00, "bonus": 0},
    ]


def quarterly_returns(record):
    """Return each month's return for a holder, one for every record after the first."""
    returns = []
    for i in range(1, len(record)):
        now = record[i]
        before = record[i - 1]
        # One share held at the end of last month is now `split` shares, each
        # worth this month's close and each paid this month's dividend.
        worth = now["bonus"] * (now["price"] + now["payout"])
        returns.append(worth / before["price"] - 1)
    return returns


def growth_of(amount, returns):
    """Return what `amount` is worth at the start and after each return, as a list."""
    values = [amount]
    for r in returns:
        values.append(values[-1] * (1 + r))
    return values


def returns_by_year(record):
    """Return a dictionary of year to that calendar year's return, the months chained."""
    returns = quarterly_returns(record)
    growth = {}
    for i in range(len(returns)):
        # The return at position i is earned in the month of record i + 1.
        year = record[i + 1]["quarter"][:4]
        if year not in growth:
            growth[year] = 1
        growth[year] = growth[year] * (1 + returns[i])
    by_year = {}
    for year in growth:
        by_year[year] = growth[year] - 1
    return by_year


def rebased_prices(record):
    """Return one price per record that ends at the last raw close and moves by the monthly returns."""
    returns = quarterly_returns(record)
    values = growth_of(1, returns)
    last = record[-1]["price"]
    adjusted = []
    for value in values:
        adjusted.append(last * value / values[-1])
    return adjusted


def test_quarterly_returns():
    plain = [
        {"quarter": "2030-Q1", "price": 50.0, "payout": 0.0, "bonus": 1},
        {"quarter": "2030-Q2", "price": 52.0, "payout": 0.0, "bonus": 1},
    ]
    assert round(quarterly_returns(plain)[0], 6) == 0.04
    paid = [plain[0], {"quarter": "2030-Q2", "price": 52.0, "payout": 1.0, "bonus": 1}]
    assert round(quarterly_returns(paid)[0], 6) == 0.06
    halved = [plain[0], {"quarter": "2030-Q2", "price": 26.0, "payout": 0.0, "bonus": 2}]
    assert round(quarterly_returns(halved)[0], 6) == 0.04
    both = [plain[0], {"quarter": "2030-Q2", "price": 26.0, "payout": 0.5, "bonus": 2}]
    assert round(quarterly_returns(both)[0], 6) == 0.06
    assert len(quarterly_returns(plain + paid)) == 3
    print("shares: all checks passed")


def main():
    """Print what the fund's record says once splits and dividends are counted."""
    record = sample_record()
    first = record[0]
    last = record[-1]
    adjusted = rebased_prices(record)
    print(f"Kestrel Mills, {first['quarter']} to {last['quarter']}")
    raw = last["price"] / first["price"] - 1
    print(f"Raw prices: {first['price']:.2f} to {last['price']:.2f}, {raw:+.1%}")
    whole = adjusted[-1] / adjusted[0] - 1
    print(f"Rebased prices: {adjusted[0]:.2f} to {adjusted[-1]:.2f}, {whole:+.1%}")
    by_year = returns_by_year(record)
    for year in by_year:
        print(f"{year}: {by_year[year]:+.1%}")
    values = growth_of(5000, quarterly_returns(record))
    print(f"5,000.00 grew to {values[-1]:,.2f}")


if __name__ == "__main__":
    test_quarterly_returns()
    main()
