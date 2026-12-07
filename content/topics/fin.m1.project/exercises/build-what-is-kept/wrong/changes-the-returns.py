def sample_returns():
    """Return the fund's monthly returns, from what 10,000 in it was worth at each month-end (made up)."""
    values = [
        10000.00, 10400.00, 10187.50, 10737.50, 11050.00,
        10762.50, 11362.50, 11802.91, 11475.75, 11853.24,
        12230.73, 12885.05, 12696.30, 13279.17, 12620.28,
        11479.89, 11885.36, 11074.42, 11644.61, 12231.95,
        12819.29, 12538.39, 13227.87, 13764.14, 13559.85,
    ]
    returns = []
    for i in range(1, len(values)):
        returns.append(values[i] / values[i - 1] - 1)
    return returns


def sample_costs():
    """Return what stands between the fund's return and the investor's. Every rate is made up."""
    return {"fee": 0.009, "spread": 0.004, "tax": 0.20, "inflation": 0.031}


def with_fee(amount, returns, fee):
    """Return what `amount` grows to through the returns, with a twelfth of the yearly fee taken each month."""
    balance = amount
    for i in range(len(returns)):
        returns[i] = (1 + returns[i]) * (1 - fee / 12) - 1
        balance = balance * (1 + returns[i])
    return balance


def with_spread(amount, returns, fee, spread):
    """Return what the investor gets out: bought at the ask, the fee each month, sold at the bid."""
    # The prices are mid prices. Buying at the ask, half the spread higher,
    # gets fewer shares for the money; selling at the bid, half the spread
    # lower, gets less money for the shares.
    bought = amount / (1 + spread / 2)
    grown = with_fee(bought, returns, fee)
    return grown * (1 - spread / 2)


def after_tax(received, paid, tax):
    """Return what's left of `received` once the gain over `paid` is taxed. A loss isn't taxed."""
    gain = received - paid
    if gain <= 0:
        return received
    return received - gain * tax


def in_start_money(value, inflation, months):
    """Return what `value` would have bought at the prices of `months` months earlier."""
    return value / (1 + inflation) ** (months / 12)


def kept(amount, returns, costs):
    """Return five amounts: with no costs, then after the fee, the spread, the tax and inflation, each on top of the last."""
    months = len(returns)
    no_costs = with_fee(amount, returns, 0)
    fee_only = with_fee(amount, returns, costs["fee"])
    sold_for = with_spread(amount, returns, costs["fee"], costs["spread"])
    taxed = after_tax(sold_for, amount, costs["tax"])
    real = in_start_money(taxed, costs["inflation"], months)
    return [no_costs, fee_only, sold_for, taxed, real]


def yearly_rate(start, end, months):
    """Return the steady yearly rate that takes `start` to `end` in that many months."""
    return (end / start) ** (12 / months) - 1


def cost_lines(amount, returns, costs):
    """Return the report on what the investor kept, as a list of lines."""
    months = len(returns)
    amounts = kept(amount, returns, costs)
    labels = [
        "No costs",
        "After the platform's fee",
        "After the spread, in and out",
        "After tax on the gain",
        "In start-of-period money",
    ]
    lines = [f"{amount:,.2f} in the fund for {months} months"]
    lines.append(f"{labels[0]}: {amounts[0]:,.2f}")
    for i in range(1, len(amounts)):
        less = amounts[i - 1] - amounts[i]
        lines.append(f"{labels[i]}: {amounts[i]:,.2f}, {less:,.2f} less")
    lines.append(f"The fund returned {yearly_rate(amount, amounts[0], months):+.1%} a year")
    lines.append(f"The investor kept {yearly_rate(amount, amounts[-1], months):+.1%} a year, after costs and inflation")
    gain = amounts[0] - amount
    if gain > 0:
        taken = (amounts[0] - amounts[-1]) / gain
        lines.append(f"Costs and inflation took {taken:.1%} of the gain")
    else:
        lines.append("There was no gain for costs to take from")
    return lines


def main():
    """Print what an investor kept of the sample fund's return."""
    for line in cost_lines(10000, sample_returns(), sample_costs()):
        print(line)


if __name__ == "__main__":
    main()
