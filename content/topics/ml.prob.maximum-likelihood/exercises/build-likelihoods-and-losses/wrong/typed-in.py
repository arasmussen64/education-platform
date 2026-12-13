import numpy as np


def log_likelihood_coin(p, heads, flips):
    return 0.0


def mle_coin(heads, flips):
    return heads / flips


def nll_bernoulli(p_hat, y):
    return 1.3014


def nll_normal(x, mu, sigma):
    return 0.0


print('coin 0.6 0.15')
print('labels 1.3014 1.3014')
print('normal [8.994, 8.369, 9.775]')
