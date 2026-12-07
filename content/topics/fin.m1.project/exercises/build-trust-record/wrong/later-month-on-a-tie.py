# Examples from the spec, worked out before the code:
#   close 2.00 -> 2.10, nothing else:                 2.10 / 2.00 - 1          = +5%
#   close 2.00 -> 2.10, dividend 0.10:                2.20 / 2.00 - 1          = +10%
#   close 2.00 -> 21.00, merge 10:                    21.00 / 10 / 2.00 - 1    = +5%
#   close 2.00 -> 21.00, merge 10, dividend 1.00:     22.00 / 10 / 2.00 - 1    = +10%
#   2025-06 is in 2025-H1 and 2025-07 is in 2025-H2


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
        # One share held at the end of last month is now 1 / merge of a share,
        # worth this month's close and paid this month's dividend.
        worth = (now["close"] + now["dividend"]) / now["merge"]
        returns.append(worth / before["close"] - 1)
    return returns


def growth_of(amount, returns):
    """Return what `amount` is worth at the start and after each return, as a list."""
    values = [amount]
    for r in returns:
        values.append(values[-1] * (1 + r))
    return values


def half_of(month):
    """Return the half-year a month is in, like 2025-H1 for 2025-01 to 2025-06."""
    if int(month[5:7]) <= 6:
        return month[:4] + "-H1"
    return month[:4] + "-H2"


def returns_by_half(history):
    """Return a dictionary of half-year to that half-year's return, the months chained."""
    returns = monthly_returns(history)
    growth = {}
    for i in range(len(returns)):
        half = half_of(history[i + 1]["month"])
        if half not in growth:
            growth[half] = 1
        growth[half] = growth[half] * (1 + returns[i])
    by_half = {}
    for half in growth:
        by_half[half] = growth[half] - 1
    return by_half


def best_and_worst(history):
    """Return the month with the highest return and the month with the lowest, the earlier one on a tie."""
    returns = monthly_returns(history)
    best = 0
    worst = 0
    for i in range(1, len(returns)):
        if returns[i] >= returns[best]:
            best = i
        if returns[i] <= returns[worst]:
            worst = i
    return history[best + 1]["month"], history[worst + 1]["month"]


def test_monthly_returns():
    start = {"month": "2030-01", "close": 2.0, "dividend": 0.0, "merge": 1}
    plain = [start, {"month": "2030-02", "close": 2.1, "dividend": 0.0, "merge": 1}]
    assert round(monthly_returns(plain)[0], 6) == 0.05
    paid = [start, {"month": "2030-02", "close": 2.1, "dividend": 0.1, "merge": 1}]
    assert round(monthly_returns(paid)[0], 6) == 0.1
    merged = [start, {"month": "2030-02", "close": 21.0, "dividend": 0.0, "merge": 10}]
    assert round(monthly_returns(merged)[0], 6) == 0.05
    both = [start, {"month": "2030-02", "close": 21.0, "dividend": 1.0, "merge": 10}]
    assert round(monthly_returns(both)[0], 6) == 0.1
    assert half_of("2030-06") == "2030-H1"
    assert half_of("2030-07") == "2030-H2"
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
