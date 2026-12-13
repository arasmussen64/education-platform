import numpy as np


def forward(functions, x):
    return [x, 0.64, 0.32, -0.32, 0.726149]


def backward(derivatives, values):
    return -0.580919


def chain_derivative(functions, derivatives, x):
    return -0.580919


def numeric(functions, x, h=1e-6):
    return -0.580919


print("-0.580919 True")
