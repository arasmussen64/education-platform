import numpy as np


def forward(functions, x):
    values = [x]
    for f in functions:
        values.append(f(values[-1]))
    return values


def backward(derivatives, values):
    grad = 1.0
    for df, v in zip(reversed(derivatives), reversed(values[:-1])):
        grad = grad * df(values[0])
    return grad


def chain_derivative(functions, derivatives, x):
    return backward(derivatives, forward(functions, x))


def numeric(functions, x, h=1e-6):
    return (forward(functions, x + h)[-1] - forward(functions, x - h)[-1]) / (2 * h)


functions = [lambda x: x**2, lambda u: u / 2, lambda v: -v, np.exp]
derivatives = [lambda x: 2 * x, lambda u: 0.5, lambda v: -1.0, np.exp]
d = chain_derivative(functions, derivatives, 0.8)
print(round(float(d), 6), abs(d - numeric(functions, 0.8)) < 1e-6)
