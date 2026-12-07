import math


def returns_of(values):
    """Return the simple return from each value to the next, as decimals."""
    returns = []
    for i in range(1, len(values)):
        returns.append(values[i] / values[i - 1] - 1)
    return returns


def sample_funds():
    """Return three funds' monthly returns over the same 24 months, by name.

    Each comes from what 10,000 in the fund was worth at each month-end. Every value is made up.
    """
    return {
        "Tarn Growth Fund": returns_of([
            10000.00, 10400.00, 10187.50, 10737.50, 11050.00,
            10762.50, 11362.50, 11802.91, 11475.75, 11853.24,
            12230.73, 12885.05, 12696.30, 13279.17, 12620.28,
            11479.89, 11885.36, 11074.42, 11644.61, 12231.95,
            12819.29, 12538.39, 13227.87, 13764.14, 13559.85,
        ]),
        "Wide Market Index": returns_of([
            10000.00, 10147.00, 9845.63, 10009.07, 10183.23,
            9694.43, 10311.00, 10547.12, 10504.93, 10723.44,
            11064.44, 11372.03, 11431.17, 11870.12, 11680.20,
            11061.15, 11501.39, 11128.74, 11539.39, 11959.43,
            12516.73, 12191.30, 12781.36, 13171.19, 12930.16,
        ]),
        "Harbour Bond Fund": returns_of([
            10000.00, 10086.00, 10207.03, 10189.68, 10123.45,
            10151.79, 10079.72, 10189.58, 10183.47, 10230.31,
            10061.51, 10051.45, 10188.15, 10160.64, 10118.99,
            10215.12, 10238.61, 10319.50, 10277.19, 10257.66,
            10235.09, 10213.60, 10215.64, 10268.76, 10375.56,
        ]),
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
        "worst fall": worst_fall(returns),
    }


def mix_returns(a, b, share_a):
    """Return the monthly returns of a mix that starts every month with `share_a` of its money in a."""
    mixed = []
    in_a = share_a
    in_b = 1 - share_a
    for i in range(len(a)):
        before = in_a + in_b
        in_a = in_a * (1 + a[i])
        in_b = in_b * (1 + b[i])
        mixed.append((in_a + in_b) / before - 1)
    return mixed


def months_ahead(a, b):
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
    fall = numbers["worst fall"]
    return f"{yearly:+.1%} a year, volatility {volatility:.1%}, worst fall {fall:.1%}"


def report_lines(funds, name, other):
    """Return the comparison as a list of lines: every fund, `name` against each, and mixes of `name` and `other`."""
    lines = []
    for fund in funds:
        lines.append(f"{fund}: {numbers_text(funds[fund])}")
    lines.append("")
    for fund in funds:
        if fund != name:
            ahead = months_ahead(funds[name], funds[fund])
            together = correlation(funds[name], funds[fund])
            months = len(funds[name])
            lines.append(f"{name} against {fund}: ahead in {ahead} of {months} months, correlation {together:.2f}")
    lines.append("")
    lines.append(f"Mixes of {name} and {other}")
    for percent in [100, 75, 50, 25, 0]:
        mixed = mix_returns(funds[name], funds[other], percent / 100)
        lines.append(f"{percent}% and {100 - percent}%: {numbers_text(mixed)}")
    share, volatility = steadiest_mix(funds[name], funds[other])
    lines.append(f"Steadiest mix: {share:.0%} in {name}, volatility {volatility:.1%}")
    return lines


def main():
    """Print the comparison for the sample funds."""
    for line in report_lines(sample_funds(), "Tarn Growth Fund", "Harbour Bond Fund"):
        print(line)


if __name__ == "__main__":
    main()
