# Examples from the spec, worked out before the code (the record is newest first):
#   price 10 -> 11, nothing else:               11 / 10 - 1            = +10%
#   price 10 -> 11, payout 0.5:                 (11 + 0.5) / 10 - 1    = +15%
#   price 10 -> 8, bonus 0.5:                   1.5 * 8 / 10 - 1       = +20%
#   price 10 -> 8, bonus 0.5, payout 0.5:       (1.5 * 8 + 0.5) / 10 - 1 = +25%
#   the payout came before the extra shares, so it's counted once, not 1.5 times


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


def oldest_first(record):
    """Return the records in a new list, oldest first."""
    ordered = list(record)
    ordered.reverse()
    return ordered


def quarterly_returns(record):
    """Return each quarter's return for a holder, oldest first, one for every quarter but the oldest."""
    ordered = oldest_first(record)
    returns = []
    for i in range(1, len(ordered)):
        now = ordered[i]
        before = ordered[i - 1]
        # One share is now 1 + bonus shares at this quarter's price. The
        # payout came before the extra shares, so it was paid once.
        worth = (1 + now["bonus"]) * now["price"] + now["payout"]
        returns.append(worth / before["price"] - 1)
    return returns


def growth_of(amount, returns):
    """Return what `amount` is worth at the start and after each return, as a list."""
    values = [amount]
    for r in returns:
        values.append(values[-1] * (1 + r))
    return values


def returns_by_year(record):
    """Return a dictionary of year to that year's return, the quarters chained, oldest year first."""
    ordered = oldest_first(record)
    returns = quarterly_returns(record)
    growth = {}
    for i in range(len(returns)):
        year = ordered[i + 1]["quarter"][:4]
        if year not in growth:
            growth[year] = 1
        growth[year] = growth[year] * (1 + returns[i])
    by_year = {}
    for year in growth:
        by_year[year] = growth[year] - 1
    return by_year


def rebased_prices(record):
    """Return one price per quarter, oldest first, that starts at 100 and moves by the quarterly returns."""
    values = growth_of(1, quarterly_returns(record))
    rebased = []
    for value in values:
        rebased.append(record[0]["price"] * value / values[-1])
    return rebased


def test_quarterly_returns():
    old = {"quarter": "2030-Q1", "price": 10.0, "payout": 0.0, "bonus": 0}
    plain = [{"quarter": "2030-Q2", "price": 11.0, "payout": 0.0, "bonus": 0}, old]
    assert round(quarterly_returns(plain)[0], 6) == 0.1
    paid = [{"quarter": "2030-Q2", "price": 11.0, "payout": 0.5, "bonus": 0}, old]
    assert round(quarterly_returns(paid)[0], 6) == 0.15
    more = [{"quarter": "2030-Q2", "price": 8.0, "payout": 0.0, "bonus": 0.5}, old]
    assert round(quarterly_returns(more)[0], 6) == 0.2
    both = [{"quarter": "2030-Q2", "price": 8.0, "payout": 0.5, "bonus": 0.5}, old]
    assert round(quarterly_returns(both)[0], 6) == 0.25
    three = [{"quarter": "2030-Q3", "price": 5.5, "payout": 0.0, "bonus": 0}, plain[0], old]
    assert round(quarterly_returns(three)[0], 6) == 0.1
    assert round(quarterly_returns(three)[1], 6) == -0.5
    print("shares: all checks passed")


def main():
    """Print what the company's record says once payouts and bonus shares are counted."""
    record = sample_record()
    newest = record[0]
    oldest = record[-1]
    print(f"Kestrel Mills, {oldest['quarter']} to {newest['quarter']}")
    raw = newest["price"] / oldest["price"] - 1
    print(f"Raw prices: {oldest['price']:.2f} to {newest['price']:.2f}, {raw:+.1%}")
    rebased = rebased_prices(record)
    whole = rebased[-1] / rebased[0] - 1
    print(f"Rebased prices: {rebased[0]:.2f} to {rebased[-1]:.2f}, {whole:+.1%}")
    by_year = returns_by_year(record)
    for year in by_year:
        print(f"{year}: {by_year[year]:+.1%}")
    values = growth_of(5000, quarterly_returns(record))
    print(f"5,000.00 grew to {values[-1]:,.2f}")


if __name__ == "__main__":
    test_quarterly_returns()
    main()
