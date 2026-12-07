def sample_returns():
    """Return the bond fund's quarterly returns, already worked out from its record (made up)."""
    return [0.021, -0.008, 0.015, 0.012, -0.019, 0.024, 0.017, 0.009]


def sample_costs():
    """Return what stands between the fund's return and the saver's. Every figure is made up."""
    return {"entry": 0.02, "fee": 25.00, "tax": 0.25, "allowance": 500, "index_start": 240.0, "index_end": 251.4}


def with_fee(amount, returns, fee):
    """Return what `amount` grows to through the returns, with the flat fee taken after each quarter."""
    balance = amount
    for r in returns:
        balance = balance * (1 + r)
        balance = balance * (1 - fee / 4)
    return balance


def with_entry(amount, returns, entry, fee):
    """Return what the saver ends with: the entry charge off the money put in, then the fee each quarter."""
    invested = amount * (1 - entry)
    return with_fee(invested, returns, fee)


def after_tax(received, paid, tax, allowance):
    """Return what's left of `received` once the gain over `paid`, above the allowance, is taxed."""
    gain = received - paid
    if gain <= allowance:
        return received
    return received - (gain - allowance) * tax


def in_start_money(value, index_start, index_end):
    """Return what `value` would have bought at the start, given the price index then and now."""
    return value * index_start / index_end


def kept(amount, returns, costs):
    """Return five amounts: with no costs, then after the entry charge, the fee, the tax and inflation, each on top of the last."""
    no_costs = with_fee(amount, returns, 0)
    entered = with_entry(amount, returns, costs["entry"], 0)
    with_fees = with_entry(amount, returns, costs["entry"], costs["fee"])
    taxed = after_tax(with_fees, amount, costs["tax"], costs["allowance"])
    real = in_start_money(taxed, costs["index_start"], costs["index_end"])
    return [no_costs, entered, with_fees, taxed, real]


def yearly_rate(start, end, quarters):
    """Return the steady yearly rate that takes `start` to `end` in that many quarters."""
    return (end / start) ** (4 / quarters) - 1


def cost_lines(amount, returns, costs):
    """Return the report on what the saver kept, as a list of lines."""
    quarters = len(returns)
    amounts = kept(amount, returns, costs)
    labels = [
        "No costs",
        "After the entry charge",
        "After the adviser's fee",
        "After tax on the gain",
        "In start-of-period money",
    ]
    lines = [f"{amount:,.2f} in the fund for {quarters} quarters"]
    lines.append(f"{labels[0]}: {amounts[0]:,.2f}")
    for i in range(1, len(amounts)):
        share = 1 - amounts[i] / amounts[i - 1]
        lines.append(f"{labels[i]}: {amounts[i]:,.2f}, {share:.1%} less")
    lines.append(f"The fund returned {yearly_rate(amount, amounts[0], quarters):+.2%} a year")
    lines.append(f"The saver kept {yearly_rate(amount, amounts[-1], quarters):+.2%} a year, after costs and inflation")
    if amounts[-1] < amount:
        lines.append(f"The saver ended {amount - amounts[-1]:,.2f} behind where they started")
    else:
        lines.append(f"The saver ended {amounts[-1] - amount:,.2f} ahead of where they started")
    return lines


def main():
    """Print what a saver kept of the sample fund's return."""
    for line in cost_lines(20000, sample_returns(), sample_costs()):
        print(line)


if __name__ == "__main__":
    main()
