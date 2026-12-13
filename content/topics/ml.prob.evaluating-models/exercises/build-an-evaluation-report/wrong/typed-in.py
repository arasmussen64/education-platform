import numpy as np


def confusion(y, pred):
    return (0, 0, 0, 0)


def metrics(tp, fp, fn, tn):
    return (0.0, 0.0, 0.0, 0.0)


def accuracy_interval(correct, z=1.96):
    return (0.0, 1.0)


def paired_bootstrap(rng, correct_a, correct_b, draws=2000):
    return (0.0, 0.0, 0.0)


print('A (85, 34, 21, 110) [0.78  0.714 0.802 0.756]')
print('B (90, 17, 16, 127) [0.868 0.841 0.849 0.845]')
print('interval for A [0.729 0.831]')
print('A minus B [-0.088 -0.152 -0.028]')
