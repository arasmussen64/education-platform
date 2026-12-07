import numpy as np

from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call of the learner's code goes through returned().

PROGRAM = (
    "cutoffs from validation: rule 30.0, model 0.36\n"
    "never warn: caught 0 of 44, false alarms 0, cost 1.833\n"
    "always warn: caught 44 of 44, false alarms 76, cost 1.267\n"
    "rule: caught 41 of 44, false alarms 13, cost 0.342\n"
    "model: caught 42 of 44, false alarms 10, cost 0.250\n"
    "model minus rule: -0.092 a day, 90% interval -0.208 to 0.009\n"
    "verdict: too close to call\n"
)

YES, NO = True, False


def returned(name, *args, **named):
    """What the learner's function returned; a crash fails the test and says what stopped."""
    call = function(name)
    try:
        return call(*args, **named)
    except AssertionError:
        raise
    except Exception as error:
        raise AssertionError(f"{name} stopped with {type(error).__name__}: {error}") from None


def close(value, expected):
    """Whether value is an array (or a list) of these numbers."""
    expected = np.asarray(expected, dtype=float)
    try:
        array = np.asarray(value, dtype=float)
    except Exception:
        return False
    return array.shape == expected.shape and bool(np.allclose(array, expected, rtol=0, atol=1e-9))


def mean_cost(y, warned):
    """The mean cost a day, worked out one day at a time."""
    total = 0.0
    for alert, warning in zip(y.tolist(), warned.tolist()):
        if alert == 1 and not warning:
            total += 5.0
        elif alert == 0 and warning:
            total += 2.0
    return total / len(y)


class Watched(np.ndarray):
    """An array that counts how often Python iterates over it, reads single elements from it, or turns it into a list."""

    iterations = 0
    elements = 0

    def __iter__(self):
        Watched.iterations += 1
        return super().__iter__()

    def __getitem__(self, key):
        result = super().__getitem__(key)
        if np.ndim(result) == 0:
            Watched.elements += 1
        return result

    def tolist(self):
        Watched.elements += self.size
        return super().tolist()


def watched(a):
    """A counting view of a, with the counts reset."""
    Watched.iterations = 0
    Watched.elements = 0
    return np.asarray(a).view(Watched)


def test_day_costs():
    """day_costs gives [5, 0, 2, 0] for alerts on the first two of four days and warnings on the middle two, and [10, 0, 1, 0] when a miss costs 10 and a false alarm 1."""
    y = np.array([1, 1, 0, 0])
    warned = np.array([NO, YES, YES, NO])
    assert close(returned("day_costs", y, warned), [5.0, 0.0, 2.0, 0.0])
    assert close(returned("day_costs", y, warned, 10.0, 1.0), [10.0, 0.0, 1.0, 0.0])
    assert close(returned("day_costs", y, warned, miss=10.0, false_alarm=1.0), [10.0, 0.0, 1.0, 0.0])
    assert close(returned("day_costs", y, ~warned), [0.0, 5.0, 0.0, 2.0])


def test_counts():
    """counts gives (2, 3, 1, 4) for ten days with 2 alerts caught, 3 false alarms, 1 alert missed and 4 quiet days, as four plain ints, and (0, 0, 3, 7) when nobody is warned."""
    y = np.array([1, 0, 0, 1, 0, 1, 0, 0, 0, 0])
    warned = np.array([YES, YES, NO, NO, YES, YES, NO, YES, NO, NO])
    got = returned("counts", y, warned)
    assert isinstance(got, (tuple, list)) and tuple(got) == (2, 3, 1, 4)
    assert all(type(value) is int for value in got)
    assert tuple(returned("counts", y, np.zeros(10, dtype=bool))) == (0, 0, 3, 7)


RISK = np.array([0.1, 0.4, 0.4, 0.8, 0.9])
ALERT = np.array([0, 0, 1, 1, 1])


def test_costs_at():
    """costs_at gives [0.8, 1.0, 1.0, 3.0] for five evenings with risks 0.1, 0.4, 0.4, 0.8, 0.9 and an alert after the last three, at the cutoffs 0, 0.4, 0.5 and 0.95."""
    cutoffs = np.array([0.0, 0.4, 0.5, 0.95])
    expected = [mean_cost(ALERT, RISK > c) for c in cutoffs]
    assert close(returned("costs_at", ALERT, RISK, cutoffs), expected)
    rng = np.random.default_rng(3)
    y = (rng.random(50) < 0.3).astype(int)
    risk = np.round(rng.random(50), 2)
    grid = np.arange(1, 100) / 100
    assert close(returned("costs_at", y, risk, grid), [mean_cost(y, risk > c) for c in grid])


def test_costs_at_no_loop():
    """costs_at never goes through the evenings one at a time in Python: handed 300 evenings in arrays that count every such read, with 25 cutoffs, it makes none."""
    rng = np.random.default_rng(4)
    y = (rng.random(300) < 0.3).astype(int)
    risk = np.round(rng.random(300), 3) + 0.0005
    grid = np.linspace(0.02, 0.98, 25)
    expected = [mean_cost(y, risk > c) for c in grid]
    watched_y = watched(y)
    watched_risk = np.asarray(risk).view(Watched)
    got = returned("costs_at", watched_y, watched_risk, grid)
    reads = Watched.iterations + Watched.elements
    assert close(got, expected)
    assert reads == 0, reads


def test_cheapest_cutoff():
    """cheapest_cutoff gives 0.3 for those five evenings among the cutoffs 0.05, 0.3 and 0.85, as a plain float; and 0.3 among 0.05, 0.2, 0.3 and 0.85, where two cost the same, and 0.2 among 0.3, 0.2 and 0.05, in that order."""
    got = returned("cheapest_cutoff", ALERT, RISK, np.array([0.05, 0.3, 0.85]))
    assert type(got) is float and got == 0.3
    assert returned("cheapest_cutoff", ALERT, RISK, np.array([0.05, 0.2, 0.3, 0.85])) == 0.3
    assert returned("cheapest_cutoff", ALERT, RISK, np.array([0.85, 0.3, 0.05])) == 0.3
    assert returned("cheapest_cutoff", ALERT, RISK, np.array([0.3, 0.2, 0.05])) == 0.2


def by_the_spec(rng, cost_a, cost_b, draws):
    """The three numbers, with the resamples drawn as the prompt says."""
    diff = cost_a - cost_b
    n = len(diff)
    means = diff[rng.integers(0, n, size=(draws, n))].mean(axis=1)
    return [float(diff.mean()), float(np.percentile(means, 5)), float(np.percentile(means, 95))]


def test_paired_bootstrap():
    """paired_bootstrap gives three plain floats: 0, 0 and 0 for the same costs twice; 0.25 three times for costs that are 0.25 apart every day; and for 120 days of made-up costs, the mean difference with the percentiles of the resamples drawn as the prompt says, for 1,000 draws and for 300."""
    rng = np.random.default_rng(7)
    a = rng.choice([0.0, 2.0, 5.0], size=120, p=[0.7, 0.2, 0.1])
    got = returned("paired_bootstrap", np.random.default_rng(1), a, a.copy())
    assert isinstance(got, (tuple, list)) and len(got) == 3 and all(type(value) is float for value in got)
    assert close(got, [0.0, 0.0, 0.0])
    assert close(returned("paired_bootstrap", np.random.default_rng(1), a + 0.25, a), [0.25, 0.25, 0.25])
    b = np.where(rng.random(120) < 0.8, a, rng.choice([0.0, 2.0, 5.0], size=120))
    got = returned("paired_bootstrap", np.random.default_rng(2), a, b)
    assert close(got, by_the_spec(np.random.default_rng(2), a, b, 1000))
    got = returned("paired_bootstrap", np.random.default_rng(2), a, b, 300)
    assert close(got, by_the_spec(np.random.default_rng(2), a, b, 300))
    got = returned("paired_bootstrap", np.random.default_rng(5), b, a, draws=300)
    assert close(got, by_the_spec(np.random.default_rng(5), b, a, 300))


def test_verdict():
    """verdict gives its three answers word for word: for the intervals -0.4 to -0.1 and 0.1 to 0.4, and for -0.2 to 0.3, -0.2 to 0 and 0 to 0.2."""
    assert returned("verdict", -0.4, -0.1) == "the model is cheaper"
    assert returned("verdict", 0.1, 0.4) == "the rule is cheaper"
    assert returned("verdict", -0.2, 0.3) == "too close to call"
    assert returned("verdict", -0.2, 0.0) == "too close to call"
    assert returned("verdict", 0.0, 0.2) == "too close to call"


def test_program():
    """Run directly, the file prints the seven lines: the two cutoffs, the four ways of warning, the difference with its interval, and the verdict."""
    assert run() == PROGRAM
