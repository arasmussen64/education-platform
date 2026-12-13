import math

import numpy as np


def binomial_pmf(k, n, p):
    return math.comb(n, k) * p**k * (1 - p) ** (n - k)


def empirical_pmf(sample, n):
    counts = np.bincount(sample, minlength=n + 1)
    return counts / len(sample)


def largest_gap(sample, n, p):
    simulated = empirical_pmf(sample, n)
    exact = np.array([binomial_pmf(k, n, p) for k in range(n + 1)])
    return float(np.abs(simulated - exact).max())


def within(sample, center, spread):
    return [float(np.mean(np.abs(sample - center) < width * spread)) for width in (1, 2, 3)]


rng = np.random.default_rng(5)
counts = rng.binomial(12, 0.25, size=100000)
print("pmf", np.round(empirical_pmf(counts, 12)[:4], 3))
print("largest gap below 0.003", largest_gap(counts, 12, 0.25) < 0.003)
draws = rng.normal(64, 2.5, size=100000)
print("within 1, 2, 3 spreads", np.round(within(draws, 64, 2.5), 3))
