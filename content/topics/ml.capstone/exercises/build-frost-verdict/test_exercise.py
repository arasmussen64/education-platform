import numpy as np

from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call of the learner's code goes through returned().

PROGRAM = (
    "cutoffs from validation: rule 8.0 C, model 0.1\n"
    "never warn: caught 0 of 71, false alarms 0, cost 3.550\n"
    "always warn: caught 71 of 71, false alarms 129, cost 0.645\n"
    "rule of thumb: caught 69 of 71, false alarms 67, cost 0.435\n"
    "model: caught 71 of 71, false alarms 45, cost 0.225\n"
    "model minus rule: -0.210 a night, 95% interval -0.380 to -0.085\n"
    "verdict: the model is cheaper\n"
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
    """The mean cost a night, worked out one night at a time."""
    total = 0.0
    for frost, warning in zip(y.tolist(), warned.tolist()):
        if frost == 1 and not warning:
            total += 10.0
        elif frost == 0 and warning:
            total += 1.0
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


def test_night_costs():
    """night_costs gives [10, 0, 1, 0] for frost on the first two of four nights and warnings on the middle two, and [4, 0, 2.5, 0] when a miss costs 4 and a false alarm 2.5."""
    y = np.array([1, 1, 0, 0])
    warned = np.array([NO, YES, YES, NO])
    assert close(returned("night_costs", y, warned), [10.0, 0.0, 1.0, 0.0])
    assert close(returned("night_costs", y, warned, 4.0, 2.5), [4.0, 0.0, 2.5, 0.0])
    assert close(returned("night_costs", y, warned, miss=4.0, false_alarm=2.5), [4.0, 0.0, 2.5, 0.0])
    assert close(returned("night_costs", y, ~warned), [0.0, 10.0, 0.0, 1.0])


def test_counts():
    """counts gives (2, 1, 3, 4) for ten nights with 2 frosts caught, 1 missed, 3 false alarms and 4 quiet nights, as four plain ints, and (0, 3, 0, 7) when nobody is warned."""
    y = np.array([1, 0, 0, 1, 0, 1, 0, 0, 0, 0])
    warned = np.array([YES, YES, NO, NO, YES, YES, NO, YES, NO, NO])
    got = returned("counts", y, warned)
    assert isinstance(got, (tuple, list)) and tuple(got) == (2, 1, 3, 4)
    assert all(type(value) is int for value in got)
    assert tuple(returned("counts", y, np.zeros(10, dtype=bool))) == (0, 3, 0, 7)


RISK = np.array([0.1, 0.4, 0.4, 0.8, 0.9])
FROST = np.array([0, 0, 1, 1, 1])
TEMP = np.array([6.0, 2.0, 2.0, 1.5, -1.0])


def test_costs_at():
    """costs_at gives [0.4, 0.2, 2.0, 6.0] for five nights with risks 0.1, 0.4, 0.4, 0.8, 0.9 and frost on the last three, at the cutoffs 0, 0.4, 0.5 and 0.95; with below=True, [6.0, 2.0, 0.2, 0.4] for evening temperatures of 6, 2, 2, 1.5 and -1 at the limits -2, 1.5, 2 and 7."""
    cutoffs = np.array([0.0, 0.4, 0.5, 0.95])
    expected = [mean_cost(FROST, RISK >= c) for c in cutoffs]
    assert close(returned("costs_at", FROST, RISK, cutoffs), expected)
    limits = np.array([-2.0, 1.5, 2.0, 7.0])
    expected = [mean_cost(FROST, TEMP <= c) for c in limits]
    assert close(returned("costs_at", FROST, TEMP, limits, below=True), expected)
    assert close(returned("costs_at", FROST, TEMP, limits, True), expected)
    rng = np.random.default_rng(3)
    y = (rng.random(50) < 0.3).astype(int)
    risk = np.round(rng.random(50), 2)
    grid = np.arange(1, 100) / 100
    assert close(returned("costs_at", y, risk, grid), [mean_cost(y, risk >= c) for c in grid])


def test_costs_at_no_loop():
    """costs_at never goes through the nights one at a time in Python: handed 300 nights in arrays that count every such read, with 25 cutoffs, it makes none."""
    rng = np.random.default_rng(4)
    y = (rng.random(300) < 0.3).astype(int)
    risk = np.round(rng.random(300), 3) + 0.0005
    grid = np.linspace(0.02, 0.98, 25)
    expected = [mean_cost(y, risk >= c) for c in grid]
    watched_y = watched(y)
    watched_risk = np.asarray(risk).view(Watched)
    got = returned("costs_at", watched_y, watched_risk, grid)
    reads = Watched.iterations + Watched.elements
    assert close(got, expected)
    assert reads == 0, reads


def test_cheapest_cutoff():
    """cheapest_cutoff gives 0.4 for those five nights among the cutoffs 0.05, 0.4 and 0.6, as a plain float; 0.2 among 0.2, 0.3 and 0.6, where the first two cost the same; and, with below=True, 2.0 among the limits 1.0, 2.0 and 6.5."""
    got = returned("cheapest_cutoff", FROST, RISK, np.array([0.05, 0.4, 0.6]))
    assert type(got) is float and got == 0.4
    assert returned("cheapest_cutoff", FROST, RISK, np.array([0.2, 0.3, 0.6])) == 0.2
    got = returned("cheapest_cutoff", FROST, TEMP, np.array([1.0, 2.0, 6.5]), below=True)
    assert type(got) is float and got == 2.0
    assert returned("cheapest_cutoff", FROST, TEMP, np.array([-5.0, -1.0, 1.5]), True) == 1.5


def by_the_spec(rng, cost_a, cost_b, draws):
    """The three numbers, with the resamples drawn as the prompt says."""
    diff = cost_a - cost_b
    n = len(diff)
    means = diff[rng.integers(0, n, size=(draws, n))].mean(axis=1)
    return [float(diff.mean()), float(np.percentile(means, 2.5)), float(np.percentile(means, 97.5))]


def test_paired_bootstrap():
    """paired_bootstrap gives three plain floats: 0, 0 and 0 for the same costs twice; 0.25 three times for costs that are 0.25 apart every night; and for 120 nights of made-up costs, the mean difference with the percentiles of the resamples drawn as the prompt says, for 2,000 draws and for 300."""
    rng = np.random.default_rng(7)
    a = rng.choice([0.0, 1.0, 10.0], size=120, p=[0.7, 0.2, 0.1])
    got = returned("paired_bootstrap", np.random.default_rng(1), a, a.copy())
    assert isinstance(got, (tuple, list)) and len(got) == 3 and all(type(value) is float for value in got)
    assert close(got, [0.0, 0.0, 0.0])
    assert close(returned("paired_bootstrap", np.random.default_rng(1), a + 0.25, a), [0.25, 0.25, 0.25])
    b = np.where(rng.random(120) < 0.8, a, rng.choice([0.0, 1.0, 10.0], size=120))
    got = returned("paired_bootstrap", np.random.default_rng(2), a, b)
    assert close(got, by_the_spec(np.random.default_rng(2), a, b, 2000))
    got = returned("paired_bootstrap", np.random.default_rng(2), a, b, 300)
    assert close(got, by_the_spec(np.random.default_rng(2), a, b, 300))
    got = returned("paired_bootstrap", np.random.default_rng(5), b, a, draws=300)
    assert close(got, by_the_spec(np.random.default_rng(5), b, a, 300))


def test_verdict():
    """verdict gives its three answers word for word: for the intervals -0.4 to -0.1 and 0.1 to 0.4, and for -0.2 to 0.3, -0.2 to 0 and 0 to 0.2."""
    assert returned("verdict", -0.4, -0.1) == "the model is cheaper"
    assert returned("verdict", 0.1, 0.4) == "the rule of thumb is cheaper"
    assert returned("verdict", -0.2, 0.3) == "not established"
    assert returned("verdict", -0.2, 0.0) == "not established"
    assert returned("verdict", 0.0, 0.2) == "not established"


def test_program():
    """Run directly, the file prints the seven lines: the two cutoffs, the four ways of warning, the difference with its interval, and the verdict."""
    assert run() == PROGRAM
