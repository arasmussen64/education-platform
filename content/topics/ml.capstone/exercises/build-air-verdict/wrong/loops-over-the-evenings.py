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


def alert_when(values, cutoff):
    """Return True for each evening that gets a warning: a value above the cutoff."""
    return values > cutoff


def day_costs(y, warned, miss=5.0, false_alarm=2.0):
    """Return what each day cost: an alert nobody warned of, a warning with no alert, or nothing."""
    alert = y == 1
    return miss * (alert & ~warned) + false_alarm * (~alert & warned)


def counts(y, warned):
    """Return (caught, false alarms, missed, quiet days) as plain ints."""
    alert = y == 1
    return (
        int(np.sum(alert & warned)),
        int(np.sum(~alert & warned)),
        int(np.sum(alert & ~warned)),
        int(np.sum(~alert & ~warned)),
    )


def costs_at(y, values, cutoffs):
    """Return the mean cost a day for every cutoff, as an array, with no loop over the evenings."""
    costs = []
    for cutoff in cutoffs:
        total = 0.0
        for i in range(len(y)):
            if y[i] == 1 and not values[i] > cutoff:
                total += 5.0
            elif y[i] == 0 and values[i] > cutoff:
                total += 2.0
        costs.append(total / len(y))
    return np.array(costs)


def cheapest_cutoff(y, values, cutoffs):
    """Return the cutoff with the lowest mean cost, the last one on a tie, as a float."""
    costs = costs_at(y, values, cutoffs)
    last = len(costs) - 1 - int(np.argmin(costs[::-1]))
    return float(cutoffs[last])


def paired_bootstrap(rng, cost_a, cost_b, draws=1000):
    """Return the mean of a minus b a day, and the 5th and 95th percentiles of that mean over resampled days."""
    diff = cost_a - cost_b
    n = len(diff)
    picks = rng.integers(0, n, size=(draws, n))
    means = diff[picks].mean(axis=1)
    return float(diff.mean()), float(np.percentile(means, 5)), float(np.percentile(means, 95))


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
