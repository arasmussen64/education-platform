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


def alert_when(values, cutoff, below=False):
    """Return True for each night that gets a warning: value at or above the cutoff, or at or below it."""
    if below:
        return values <= cutoff
    return values >= cutoff


def day_costs(y, warned, miss=10.0, false_alarm=1.0):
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
    cutoffs = np.asarray(cutoffs, dtype=float)
    if below:
        warned = values[None, :] <= cutoffs[:, None]
    else:
        warned = values[None, :] >= cutoffs[:, None]
    frost = (y == 1)[None, :]
    return (10.0 * (frost & ~warned) + 1.0 * (~frost & warned)).mean(axis=1)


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
        return "the rule is cheaper"
    return "too close to call"


def line(name, y, warned):
    """Return one line of the report for one way of warning."""
    caught, false_alarms, missed, quiet = counts(y, warned)
    cost = day_costs(y, warned).mean()
    return f"{name}: caught {caught} of {caught + missed}, false alarms {false_alarms}, cost {cost:.3f}"


def main():
    """Choose both cutoffs on the validation evenings, then judge on the test evenings."""
    y_val, pm_val, risk_val = scored_evenings(150, seed=31)
    y_test, pm_test, risk_test = scored_evenings(120, seed=32)
    limit = cheapest_cutoff(y_val, pm_val, np.arange(10.0, 70.01, 2.5))
    cutoff = cheapest_cutoff(y_val, risk_val, np.arange(1, 100) / 100)
    print(f"cutoffs from validation: rule {limit}, model {cutoff}")
    never = np.zeros(len(y_test), dtype=bool)
    rule = alert_when(pm_test, limit)
    model = alert_when(risk_test, cutoff)
    print(line("never warn", y_test, never))
    print(line("always warn", y_test, ~never))
    print(line("rule", y_test, rule))
    print(line("model", y_test, model))
    rng = np.random.default_rng(33)
    mean, low, high = paired_bootstrap(rng, day_costs(y_test, model), day_costs(y_test, rule))
    print(f"model minus rule: {mean:.3f} a day, 90% interval {low:.3f} to {high:.3f}")
    print("verdict:", verdict(low, high))


if __name__ == "__main__":
    main()
