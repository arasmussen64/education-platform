import math


def sample_funds():
    """Return three investments' quarterly returns over the same 8 quarters, by name (made up)."""
    return {
        "Calder Mills": [0.062, -0.041, 0.035, 0.080, -0.095, 0.054, 0.047, -0.012],
        "Rook Lane Trust": [0.031, -0.012, 0.018, 0.044, -0.060, 0.039, 0.021, 0.004],
        "Old Mill Bonds": [0.008, 0.011, -0.004, 0.006, 0.013, -0.002, 0.007, 0.009],
    }


def yearly_return(returns):
    """Return the steady yearly rate that grows money as much as these monthly returns did."""
    growth = 1
    for r in returns:
        growth = growth * (1 + r)
    return growth ** (12 / len(returns)) - 1


def deviation(returns):
    """Return the sample standard deviation of the returns."""
    mean = sum(returns) / len(returns)
    total = 0
    for r in returns:
        total = total + (r - mean) ** 2
    return math.sqrt(total / (len(returns) - 1))


def yearly_volatility(returns):
    """Return the monthly returns' sample standard deviation, scaled up to a year."""
    return deviation(returns) * math.sqrt(12)


def worst_fall(returns):
    """Return the largest fall of the money's value from an earlier high, as a decimal."""
    value = 1
    high = 1
    worst = 0.0
    for r in returns:
        value = value * (1 + r)
        if value > high:
            high = value
        fall = 1 - value / high
        if fall > worst:
            worst = fall
    return worst


def summary(returns):
    """Return a fund's three numbers as a dictionary: its return, volatility and worst fall."""
    return {
        "return": yearly_return(returns),
        "volatility": yearly_volatility(returns),
        "worst quarter": worst_fall(returns),
    }


def mix_returns(a, b, share_a):
    """Return the monthly returns of a mix that starts every month with `share_a` of its money in a."""
    mixed = []
    for i in range(len(a)):
        mixed.append(share_a * a[i] + (1 - share_a) * b[i])
    return mixed


def quarters_behind(a, b):
    """Return how many months a's return was higher than b's."""
    count = 0
    for i in range(len(a)):
        if a[i] > b[i]:
            count = count + 1
    return count


def correlation(a, b):
    """Return the correlation of two lists of returns of the same length."""
    mean_a = sum(a) / len(a)
    mean_b = sum(b) / len(b)
    together = 0
    for i in range(len(a)):
        together = together + (a[i] - mean_a) * (b[i] - mean_b)
    covariance = together / (len(a) - 1)
    return covariance / (deviation(a) * deviation(b))


def steadiest_mix(a, b):
    """Return the share in a, of every whole percent from 0 to 100, with the lowest volatility, and that volatility."""
    best_share = 0.0
    best = yearly_volatility(mix_returns(a, b, 0.0))
    for i in range(1, 101):
        share = i / 100
        volatility = yearly_volatility(mix_returns(a, b, share))
        if volatility < best:
            best_share = share
            best = volatility
    return best_share, best


def numbers_text(returns):
    """Return a fund's three numbers as the text every line of the report uses."""
    numbers = summary(returns)
    yearly = numbers["return"]
    volatility = numbers["volatility"]
    fall = numbers["worst quarter"]
    return f"{yearly:+.1%} a year, volatility {volatility:.1%}, worst quarter {fall:+.1%}"


def report_lines(funds, name, other):
    """Return the comparison as a list of lines: every fund, `name` against each, and mixes of `name` and `other`."""
    lines = []
    for fund in funds:
        lines.append(f"{fund}: {numbers_text(funds[fund])}")
    lines.append("")
    for fund in funds:
        if fund != name:
            ahead = quarters_behind(funds[name], funds[fund])
            together = correlation(funds[name], funds[fund])
            months = len(funds[name])
            lines.append(f"{name} against {fund}: behind in {ahead} of {months} quarters, correlation {together:.2f}")
    lines.append("")
    lines.append(f"Mixes of {name} and {other}, left alone")
    for percent in [0, 20, 40, 60, 80, 100]:
        mixed = mix_returns(funds[name], funds[other], percent / 100)
        lines.append(f"{percent}% and {100 - percent}%: {numbers_text(mixed)}")
    share, volatility = steadiest_mix(funds[name], funds[other])
    lines.append(f"Steadiest mix: {share:.0%} in {name} at the start, volatility {volatility:.1%}")
    return lines


def main():
    """Print the comparison for the sample funds."""
    for line in report_lines(sample_funds(), "Calder Mills", "Old Mill Bonds"):
        print(line)


if __name__ == "__main__":
    main()
