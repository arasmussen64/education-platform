# Examples from the spec, worked out before the code:
#   close 50 -> 52, nothing else:           52 / 50 - 1         = +4%
#   close 50 -> 52, dividend 1:             (52 + 1) / 50 - 1   = +6%
#   close 50 -> 26, split 2:                2 * 26 / 50 - 1     = +4%
#   close 50 -> 26, split 2, dividend 0.5:  2 * 26.5 / 50 - 1   = +6%
#   returns +10% then -10% turn 100 into 110 and then 99


def sample_history():
    """Return the trust's raw month-end records, oldest first. Every price is made up."""
    return [
        {"month": "2024-12", "close": 2.40, "dividend": 0.00, "merge": 1},
        {"month": "2025-01", "close": 2.52, "dividend": 0.00, "merge": 1},
        {"month": "2025-02", "close": 2.46, "dividend": 0.00, "merge": 1},
        {"month": "2025-03", "close": 2.31, "dividend": 0.00, "merge": 1},
        {"month": "2025-04", "close": 2.38, "dividend": 0.00, "merge": 1},
        {"month": "2025-05", "close": 2.20, "dividend": 0.00, "merge": 1},
        {"month": "2025-06", "close": 2.26, "dividend": 0.05, "merge": 1},
        {"month": "2025-07", "close": 2.35, "dividend": 0.00, "merge": 1},
        {"month": "2025-08", "close": 24.10, "dividend": 0.00, "merge": 10},
        {"month": "2025-09", "close": 23.50, "dividend": 0.00, "merge": 1},
        {"month": "2025-10", "close": 25.20, "dividend": 0.00, "merge": 1},
        {"month": "2025-11", "close": 26.00, "dividend": 0.00, "merge": 1},
        {"month": "2025-12", "close": 25.40, "dividend": 0.60, "merge": 1},
    ]


def monthly_returns(history):
    """Return each month's return for a holder, one for every record after the first."""
    returns = []
    for i in range(1, len(history)):
        now = history[i]
        before = history[i - 1]
        # One share held at the end of last month is now `split` shares, each
        # worth this month's close and each paid this month's dividend.
        worth = now["merge"] * (now["close"] + now["dividend"])
        returns.append(worth / before["close"] - 1)
    return returns


def growth_of(amount, returns):
    """Return what `amount` is worth at the start and after each return, as a list."""
    values = [amount]
    for r in returns:
        values.append(values[-1] * (1 + r))
    return values


def returns_by_half(history):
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


def best_and_worst(history):
    """Return the month with the highest return and the month with the lowest, the earlier one on a tie."""
    returns = monthly_returns(history)
    best = 0
    worst = 0
    for i in range(1, len(returns)):
        if returns[i] > returns[best]:
            best = i
        if returns[i] < returns[worst]:
            worst = i
    return history[best + 1]["month"], history[worst + 1]["month"]


def test_monthly_returns():
    plain = [
        {"month": "2030-01", "close": 50.0, "dividend": 0.0, "merge": 1},
        {"month": "2030-02", "close": 52.0, "dividend": 0.0, "merge": 1},
    ]
    assert round(monthly_returns(plain)[0], 6) == 0.04
    paid = [plain[0], {"month": "2030-02", "close": 52.0, "dividend": 1.0, "merge": 1}]
    assert round(monthly_returns(paid)[0], 6) == 0.06
    halved = [plain[0], {"month": "2030-02", "close": 26.0, "dividend": 0.0, "merge": 2}]
    assert round(monthly_returns(halved)[0], 6) == 0.04
    both = [plain[0], {"month": "2030-02", "close": 26.0, "dividend": 0.5, "merge": 2}]
    assert round(monthly_returns(both)[0], 6) == 0.06
    assert len(monthly_returns(plain + paid)) == 3
    print("trust: all checks passed")


def main():
    """Print what the trust's record says once dividends and the share merge are counted."""
    history = sample_history()
    returns = monthly_returns(history)
    print(f"Fen Lane Trust, {history[0]['month']} to {history[-1]['month']}")
    by_half = returns_by_half(history)
    for half in by_half:
        print(f"{half}: {by_half[half]:+.1%}")
    by_month = {}
    for i in range(len(returns)):
        by_month[history[i + 1]["month"]] = returns[i]
    best, worst = best_and_worst(history)
    print(f"Best month: {best}, {by_month[best]:+.1%}")
    print(f"Worst month: {worst}, {by_month[worst]:+.1%}")
    values = growth_of(2000, returns)
    print(f"2,000.00 grew to {values[-1]:,.2f}")


if __name__ == "__main__":
    test_monthly_returns()
    main()
