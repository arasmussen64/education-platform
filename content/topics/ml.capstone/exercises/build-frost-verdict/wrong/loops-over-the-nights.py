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


def warn_when(values, cutoff, below=False):
    """Return True for each night that gets a warning: value at or above the cutoff, or at or below it."""
    if below:
        return values <= cutoff
    return values >= cutoff


def night_costs(y, warned, miss=10.0, false_alarm=1.0):
    """Return what each night cost: a frost with no warning, a warning with no frost, or nothing."""
    frost = y == 1
    return miss * (frost & ~warned) + false_alarm * (~frost & warned)


def counts(y, warned):
    """Return (caught, missed, false alarms, quiet nights) as plain ints."""
    frost = y == 1
    return (
        int(np.sum(frost & warned)),
        int(np.sum(frost & ~warned)),
        int(np.sum(~frost & warned)),
        int(np.sum(~frost & ~warned)),
    )


def costs_at(y, values, cutoffs, below=False):
    """Return the mean cost a night for every cutoff, as an array, with no loop over the nights."""
    costs = []
    for cutoff in cutoffs:
        total = 0.0
        for i in range(len(y)):
            warned = values[i] <= cutoff if below else values[i] >= cutoff
            if y[i] == 1 and not warned:
                total += 10.0
            elif y[i] == 0 and warned:
                total += 1.0
        costs.append(total / len(y))
    return np.array(costs)


def cheapest_cutoff(y, values, cutoffs, below=False):
    """Return the cutoff with the lowest mean cost, the first one on a tie, as a float."""
    return float(cutoffs[np.argmin(costs_at(y, values, cutoffs, below))])


def paired_bootstrap(rng, cost_a, cost_b, draws=2000):
    """Return the mean of a minus b a night, and the 2.5th and 97.5th percentiles of that mean over resampled nights."""
    diff = cost_a - cost_b
    n = len(diff)
    picks = rng.integers(0, n, size=(draws, n))
    means = diff[picks].mean(axis=1)
    return float(diff.mean()), float(np.percentile(means, 2.5)), float(np.percentile(means, 97.5))


def verdict(low, high):
    """Return what an interval for model minus rule lets us say."""
    if high < 0:
        return "the model is cheaper"
    if low > 0:
        return "the rule of thumb is cheaper"
    return "not established"


def line(name, y, warned):
    """Return one line of the report for one way of warning."""
    caught, missed, false_alarms, quiet = counts(y, warned)
    cost = night_costs(y, warned).mean()
    return f"{name}: caught {caught} of {caught + missed}, false alarms {false_alarms}, cost {cost:.3f}"


def main():
    """Choose both cutoffs on the validation nights, then judge on the test nights."""
    y_val, temp_val, risk_val = scored_nights(160, seed=21)
    y_test, temp_test, risk_test = scored_nights(200, seed=22)
    limit = cheapest_cutoff(y_val, temp_val, np.arange(-2.0, 12.01, 0.5), below=True)
    cutoff = cheapest_cutoff(y_val, risk_val, np.arange(1, 100) / 100)
    print(f"cutoffs from validation: rule {limit} C, model {cutoff}")
    never = np.zeros(len(y_test), dtype=bool)
    rule = warn_when(temp_test, limit, below=True)
    model = warn_when(risk_test, cutoff)
    print(line("never warn", y_test, never))
    print(line("always warn", y_test, ~never))
    print(line("rule of thumb", y_test, rule))
    print(line("model", y_test, model))
    rng = np.random.default_rng(23)
    mean, low, high = paired_bootstrap(rng, night_costs(y_test, model), night_costs(y_test, rule))
    print(f"model minus rule: {mean:.3f} a night, 95% interval {low:.3f} to {high:.3f}")
    print("verdict:", verdict(low, high))


if __name__ == "__main__":
    main()
