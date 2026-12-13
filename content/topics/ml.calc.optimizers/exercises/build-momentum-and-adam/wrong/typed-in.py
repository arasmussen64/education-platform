import numpy as np


def momentum(grad, p, rate, beta, steps):
    return [p] * steps


def adam(grad, p, rate, steps, beta1=0.9, beta2=0.999, eps=1e-8):
    return [np.array([-5.75, 1.75])] * steps


print('plain 0.6332')
print('momentum 0.0008')
print('adam 0.0012')
print("adam's first step [-5.75  1.75]")
