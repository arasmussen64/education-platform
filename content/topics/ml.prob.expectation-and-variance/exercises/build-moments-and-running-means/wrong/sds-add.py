import math

import numpy as np


def moments(values, probs):
    mean = float((values * probs).sum())
    variance = float(((values - mean) ** 2 * probs).sum())
    return mean, variance


def sum_of_independent(means, variances):
    return float(sum(means)), float(sum(math.sqrt(v) for v in variances) ** 2)


def running_means(sample):
    return np.cumsum(sample) / np.arange(1, len(sample) + 1)


def standardize(x, mean, sd):
    return (x - mean) / sd


die = np.arange(1, 9)
fair = np.full(8, 1 / 8)
mean, variance = moments(die, fair)
print("one die", mean, round(variance, 4))
total_mean, total_variance = sum_of_independent([mean] * 20, [variance] * 20)
print("twenty dice", total_mean, round(total_variance, 4))
rng = np.random.default_rng(7)
means = running_means(rng.integers(1, 9, size=10000))
print("running", np.round(means[[9, 99, 999, 9999]], 3))
print("z", standardize(np.array([52.0, 85.0]), 70, 12))
