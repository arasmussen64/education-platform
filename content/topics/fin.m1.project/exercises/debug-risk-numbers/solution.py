import math


def sample_months():
    """Return the month-ends of the sample, oldest first."""
    return [
        "2023-12", "2024-01", "2024-02", "2024-03", "2024-04", "2024-05", "2024-06",
        "2024-07", "2024-08", "2024-09", "2024-10", "2024-11", "2024-12", "2025-01",
        "2025-02", "2025-03", "2025-04", "2025-05", "2025-06", "2025-07", "2025-08",
        "2025-09", "2025-10", "2025-11", "2025-12",
    ]


def sample_fund():
    """Return what 10,000 in the fund was worth at each month-end, dividends put back in (made up)."""
    return [
        10000.00, 10400.00, 10187.50, 10737.50, 11050.00, 10762.50, 11362.50,
        11802.91, 11475.75, 11853.24, 12230.73, 12885.05, 12696.30, 13279.17,
        12620.28, 11479.89, 11885.36, 11074.42, 11644.61, 12231.95, 12819.29,
        12538.39, 13227.87, 13764.14, 13559.85,
    ]


def sample_index():
    """Return what 10,000 in the market index was worth at each month-end (made up)."""
    return [
        10000.00, 10147.00, 9845.63, 10009.07, 10183.23, 9694.43, 10311.00,
        10547.12, 10504.93, 10723.44, 11064.44, 11372.03, 11431.17, 11870.12,
        11680.20, 11061.15, 11501.39, 11128.74, 11539.39, 11959.43, 12516.73,
        12191.30, 12781.36, 13171.19, 12930.16,
    ]


def simple_returns(values):
    """Return the simple return from each value to the next, as decimals."""
    returns = []
    for i in range(1, len(values)):
        returns.append(values[i] / values[i - 1] - 1)
    return returns


def yearly_return(returns, periods_per_year):
    """Return the steady yearly rate that grows money as much as these returns did.

    The returns are one after another, `periods_per_year` of them to a year.
    """
    growth = 1
    for r in returns:
        growth = growth * (1 + r)
    years = len(returns) / periods_per_year
    return growth ** (1 / years) - 1


def yearly_volatility(returns, periods_per_year):
    """Return the sample standard deviation of the returns, scaled up to a year."""
    mean = sum(returns) / len(returns)
    total = 0
    for r in returns:
        total = total + (r - mean) ** 2
    spread = math.sqrt(total / (len(returns) - 1))
    return spread * math.sqrt(periods_per_year)


def worst_fall(values):
    """Return the largest fall from a peak to a later low, and where it was.

    Three values: the fall as a decimal (0.25 for a fall of 25%), the position
    of the peak it fell from, and the position of the low it reached. For
    values that never fall: 0.0, 0, 0.
    """
    peak = 0
    worst = 0.0
    worst_peak = 0
    worst_low = 0
    for i in range(len(values)):
        if values[i] > values[peak]:
            peak = i
        fall = 1 - values[i] / values[peak]
        if fall > worst:
            worst = fall
            worst_peak = peak
            worst_low = i
    return worst, worst_peak, worst_low


def correlation(a, b):
    """Return the correlation of two lists of returns of the same length.

    That's their sample covariance divided by both sample standard deviations:
    1 when they always move together, -1 when they always move opposite ways.
    """
    mean_a = sum(a) / len(a)
    mean_b = sum(b) / len(b)
    together = 0
    spread_a = 0
    spread_b = 0
    for i in range(len(a)):
        together = together + (a[i] - mean_a) * (b[i] - mean_b)
        spread_a = spread_a + (a[i] - mean_a) ** 2
        spread_b = spread_b + (b[i] - mean_b) ** 2
    covariance = together / (len(a) - 1)
    deviation_a = math.sqrt(spread_a / (len(a) - 1))
    deviation_b = math.sqrt(spread_b / (len(b) - 1))
    return covariance / (deviation_a * deviation_b)


def main():
    """Print the risk numbers of the sample fund beside the index's."""
    months = sample_months()
    fund = sample_fund()
    index = sample_index()
    fund_returns = simple_returns(fund)
    index_returns = simple_returns(index)
    print(f"Tarn Growth Fund against the Wide Market Index, {len(fund_returns)} months")
    fund_yearly = yearly_return(fund_returns, 12)
    index_yearly = yearly_return(index_returns, 12)
    print(f"Return a year: fund {fund_yearly:+.1%}, index {index_yearly:+.1%}")
    fund_risk = yearly_volatility(fund_returns, 12)
    index_risk = yearly_volatility(index_returns, 12)
    print(f"Volatility a year: fund {fund_risk:.1%}, index {index_risk:.1%}")
    fall, peak, low = worst_fall(fund)
    print(f"Worst fall: fund {fall:.1%}, from {months[peak]} to {months[low]}")
    fall, peak, low = worst_fall(index)
    print(f"Worst fall: index {fall:.1%}, from {months[peak]} to {months[low]}")
    print(f"Correlation: {correlation(fund_returns, index_returns):.2f}")


if __name__ == "__main__":
    main()
