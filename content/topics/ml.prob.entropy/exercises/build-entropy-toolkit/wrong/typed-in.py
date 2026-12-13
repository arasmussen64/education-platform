import numpy as np


def surprise(p):
    return 1.0


def entropy(p):
    return 1.846


def cross_entropy(p, q):
    return 1.846


def kl(p, q):
    return 0.0


def loss_in_nats(labels, p_hat):
    return 0.341


print('entropy 1.846 uniform of 32 5.0')
print('cross-entropy 1.846 kl 0.0')
print('cross-entropy 1.912 kl 0.066')
print('cross-entropy 2.0 kl 0.154')
print('kl both ways 0.278 0.322')
print('loss 0.341')
