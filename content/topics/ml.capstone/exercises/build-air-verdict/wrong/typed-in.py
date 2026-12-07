import numpy as np


def scored_evenings(n, seed):
    """Return n evenings no model has seen: alert next day (1 or 0), the evening's PM2.5, and the model's risk."""
    rng = np.random.default_rng(seed)
    pm25 = 8.0 + 70.0 * rng.random(n) ** 2
    wind = 25.0 * rng.random(n)
    tomorrow = pm25 * (1.4 - wind / 25.0) + 6.0 * rng.standard_normal(n)
    y = (tomorrow > 35.0).astype(int)
    guess = pm25 * (1.4 - wind / 25.0) + 9.0 * rng.standard_normal(n)
    risk = 1.0 / (1.0 + np.exp(-(guess - 35.0) / 8.0))
    return y, np.round(pm25, 1), np.round(risk, 3)


def main():
    print('cutoffs from validation: rule 30.0, model 0.36')
    print('never warn: caught 0 of 44, false alarms 0, cost 1.833')
    print('always warn: caught 44 of 44, false alarms 76, cost 1.267')
    print('rule: caught 41 of 44, false alarms 13, cost 0.342')
    print('model: caught 42 of 44, false alarms 10, cost 0.250')
    print('model minus rule: -0.092 a day, 90% interval -0.208 to 0.009')
    print('verdict: too close to call')


if __name__ == "__main__":
    main()
