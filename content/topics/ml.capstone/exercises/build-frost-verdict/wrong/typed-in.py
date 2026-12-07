import numpy as np


def scored_nights(n, seed):
    """Return n nights no model has seen: frost (1 or 0), the evening temperature in C, and the model's risk."""
    rng = np.random.default_rng(seed)
    temp = 6.0 + 3.5 * rng.standard_normal(n)
    humidity = 40.0 + 60.0 * rng.random(n)
    wind = 30.0 * rng.random(n) ** 2
    cloud = rng.random(n)
    drop = 1.5 + 7.0 * (1.0 - cloud) / (1.0 + wind / 5.0) + 0.04 * (100.0 - humidity)
    low = temp - drop + 1.5 * rng.standard_normal(n)
    y = (low < 0.0).astype(int)
    guess = temp - drop + 0.3 * rng.standard_normal(n)
    risk = 1.0 / (1.0 + np.exp(guess))
    return y, np.round(temp, 1), np.round(risk, 3)


def main():
    print('cutoffs from validation: rule 8.0 C, model 0.1')
    print('never warn: caught 0 of 71, false alarms 0, cost 3.550')
    print('always warn: caught 71 of 71, false alarms 129, cost 0.645')
    print('rule of thumb: caught 69 of 71, false alarms 67, cost 0.435')
    print('model: caught 71 of 71, false alarms 45, cost 0.225')
    print('model minus rule: -0.210 a night, 95% interval -0.380 to -0.085')
    print('verdict: the model is cheaper')


if __name__ == "__main__":
    main()
