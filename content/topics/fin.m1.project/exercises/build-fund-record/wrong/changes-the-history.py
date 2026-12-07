# Examples from the spec, worked out before the code:
#   close 50 -> 52, nothing else:           52 / 50 - 1         = +4%
#   close 50 -> 52, dividend 1:             (52 + 1) / 50 - 1   = +6%
#   close 50 -> 26, split 2:                2 * 26 / 50 - 1     = +4%
#   close 50 -> 26, split 2, dividend 0.5:  2 * 26.5 / 50 - 1   = +6%
#   returns +10% then -10% turn 100 into 110 and then 99


def sample_history():
    """Return the fund's raw month-end records, oldest first. Every price is made up."""
    return [
        {"month": "2023-12", "close": 80.00, "dividend": 0.00, "split": 1},
        {"month": "2024-01", "close": 83.20, "dividend": 0.00, "split": 1},
        {"month": "2024-02", "close": 81.50, "dividend": 0.00, "split": 1},
        {"month": "2024-03", "close": 85.90, "dividend": 0.00, "split": 1},
        {"month": "2024-04", "close": 88.40, "dividend": 0.00, "split": 1},
        {"month": "2024-05", "close": 86.10, "dividend": 0.00, "split": 1},
        {"month": "2024-06", "close": 90.30, "dividend": 0.60, "split": 1},
        {"month": "2024-07", "close": 93.80, "dividend": 0.00, "split": 1},
        {"month": "2024-08", "close": 91.20, "dividend": 0.00, "split": 1},
        {"month": "2024-09", "close": 47.10, "dividend": 0.00, "split": 2},
        {"month": "2024-10", "close": 48.60, "dividend": 0.00, "split": 1},
        {"month": "2024-11", "close": 51.20, "dividend": 0.00, "split": 1},
        {"month": "2024-12", "close": 50.10, "dividend": 0.35, "split": 1},
        {"month": "2025-01", "close": 52.40, "dividend": 0.00, "split": 1},
        {"month": "2025-02", "close": 49.80, "dividend": 0.00, "split": 1},
        {"month": "2025-03", "close": 45.30, "dividend": 0.00, "split": 1},
        {"month": "2025-04", "close": 46.90, "dividend": 0.00, "split": 1},
        {"month": "2025-05", "close": 43.70, "dividend": 0.00, "split": 1},
        {"month": "2025-06", "close": 45.60, "dividend": 0.35, "split": 1},
        {"month": "2025-07", "close": 47.90, "dividend": 0.00, "split": 1},
        {"month": "2025-08", "close": 50.20, "dividend": 0.00, "split": 1},
        {"month": "2025-09", "close": 49.10, "dividend": 0.00, "split": 1},
        {"month": "2025-10", "close": 51.80, "dividend": 0.00, "split": 1},
        {"month": "2025-11", "close": 53.90, "dividend": 0.00, "split": 1},
        {"month": "2025-12", "close": 52.70, "dividend": 0.40, "split": 1},
    ]


def monthly_returns(history):
    """Return each month's return for a holder, one for every record after the first."""
    returns = []
    for i in range(1, len(history)):
        now = history[i]
        before = history[i - 1]
        # One share held at the end of last month is now `split` shares, each
        # worth this month's close and each paid this month's dividend.
        worth = now["split"] * (now["close"] + now["dividend"])
        returns.append(worth / before["close"] - 1)
    return returns


def growth_of(amount, returns):
    """Return what `amount` is worth at the start and after each return, as a list."""
    values = [amount]
    for r in returns:
        values.append(values[-1] * (1 + r))
    return values


def returns_by_year(history):
    """Return a dictionary of year to that calendar year's return, the months chained."""
    returns = monthly_returns(history)
    growth = {}
    for i in range(len(returns)):
        # The return at position i is earned in the month of record i + 1.
        year = history[i + 1]["month"][:4]
        if year not in growth:
            growth[year] = 1
        growth[year] = growth[year] * (1 + returns[i])
    by_year = {}
    for year in growth:
        by_year[year] = growth[year] - 1
    return by_year


def adjusted_closes(history):
    """Return one price per record that ends at the last raw close and moves by the monthly returns."""
    returns = monthly_returns(history)
    values = growth_of(1, returns)
    last = history[-1]["close"]
    adjusted = []
    for i in range(len(values)):
        history[i]["close"] = last * values[i] / values[-1]
        adjusted.append(history[i]["close"])
    return adjusted


def test_monthly_returns():
    plain = [
        {"month": "2030-01", "close": 50.0, "dividend": 0.0, "split": 1},
        {"month": "2030-02", "close": 52.0, "dividend": 0.0, "split": 1},
    ]
    assert round(monthly_returns(plain)[0], 6) == 0.04
    paid = [plain[0], {"month": "2030-02", "close": 52.0, "dividend": 1.0, "split": 1}]
    assert round(monthly_returns(paid)[0], 6) == 0.06
    halved = [plain[0], {"month": "2030-02", "close": 26.0, "dividend": 0.0, "split": 2}]
    assert round(monthly_returns(halved)[0], 6) == 0.04
    both = [plain[0], {"month": "2030-02", "close": 26.0, "dividend": 0.5, "split": 2}]
    assert round(monthly_returns(both)[0], 6) == 0.06
    assert len(monthly_returns(plain + paid)) == 3
    print("fundcheck: all checks passed")


def main():
    """Print what the fund's record says once splits and dividends are counted."""
    history = sample_history()
    first = history[0]
    last = history[-1]
    adjusted = adjusted_closes(history)
    print(f"Tarn Growth Fund, {first['month']} to {last['month']}")
    raw = last["close"] / first["close"] - 1
    print(f"Raw closes: {first['close']:.2f} to {last['close']:.2f}, {raw:+.1%}")
    whole = adjusted[-1] / adjusted[0] - 1
    print(f"Adjusted closes: {adjusted[0]:.2f} to {adjusted[-1]:.2f}, {whole:+.1%}")
    by_year = returns_by_year(history)
    for year in by_year:
        print(f"{year}: {by_year[year]:+.1%}")
    values = growth_of(10000, monthly_returns(history))
    print(f"10,000.00 grew to {values[-1]:,.2f}")


if __name__ == "__main__":
    test_monthly_returns()
    main()
