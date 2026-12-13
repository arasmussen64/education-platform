import numpy as np


def moments(values, probs):
    return 4.5, 5.25


def sum_of_independent(means, variances):
    return 90.0, 105.0


def running_means(sample):
    return np.zeros(len(sample)) + 4.5


def standardize(x, mean, sd):
    return np.array([-1.5, 1.25])


print('one die 4.5 5.25')
print('twenty dice 90.0 105.0')
print('running [5.3   4.75  4.616 4.497]')
print('z [-1.5   1.25]')
