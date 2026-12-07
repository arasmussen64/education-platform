import re

import numpy as np

from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call of the learner's code goes through returned().
#
# Nothing here pins a number that comes out of many training steps: the
# browser's Python and a laptop's can differ in the last digit of an
# exponential, and thousands of steps can grow that. The steps themselves are
# checked one at a time, against the learner's own gradients, and the trained
# model is held to a bar on mornings it hasn't seen.

KEYS = ["W1", "b1", "W2", "b2"]


def returned(name, *args, **named):
    """What the learner's function returned; a crash fails the test and says what stopped."""
    call = function(name)
    try:
        with np.errstate(all="ignore"):
            return call(*args, **named)
    except AssertionError:
        raise
    except Exception as error:
        raise AssertionError(f"{name} stopped with {type(error).__name__}: {error}") from None


def mornings(n, seed):
    """n mornings in standard units with a label, made the way the prompt's are."""
    rng = np.random.default_rng(seed)
    wind = np.abs(28.0 + 16.0 * rng.standard_normal(n))
    wave = np.abs(0.045 * wind + 0.5 * rng.standard_normal(n))
    visibility = 20.0 * rng.random(n)
    rough = np.maximum(wave - 2.0, 0.0) + np.maximum(wind - 50.0, 0.0) / 10.0 + np.maximum(3.0 - visibility, 0.0) / 3.0
    y = (rough + 0.18 * rng.standard_normal(n) > 0.3).astype(int)
    X = np.column_stack([(wind - 28.0) / 16.0, (wave - 1.3) / 0.85, (visibility - 10.0) / 5.8])
    return X, y


def some_params(seed, n_in=3, n_hidden=5):
    """Weights and biases that are nobody's starting values, biases included."""
    rng = np.random.default_rng(seed)
    return {
        "W1": rng.standard_normal((n_in, n_hidden)) * 0.7,
        "b1": rng.standard_normal(n_hidden) * 0.3,
        "W2": rng.standard_normal(n_hidden) * 0.7,
        "b2": np.array(0.2),
    }


def by_hand():
    """A network small enough to work out on paper: two inputs, two hidden units."""
    return {
        "W1": np.array([[1.0, -1.0], [0.0, 0.0]]),
        "b1": np.array([0.0, 0.0]),
        "W2": np.array([1.0, 0.5]),
        "b2": np.array(0.0),
    }


THREE = np.array([[0.0, 0.0], [1.0, 0.0], [-2.0, 0.0]])


def sigmoid(z):
    return 1 / (1 + np.exp(-z))


def copy_of(params):
    return {key: np.array(params[key], dtype=float) for key in KEYS}


def is_params(value, like):
    """Whether value is a dictionary of the four arrays, shaped like `like`."""
    if not isinstance(value, dict) or sorted(value) != sorted(KEYS):
        return False
    return all(np.shape(value[key]) == np.shape(like[key]) for key in KEYS)


def same(a, b, tolerance=1e-9):
    return all(np.allclose(np.asarray(a[key], dtype=float), b[key], rtol=0, atol=tolerance) for key in KEYS)


def numeric(loss, params, X, y, decay):
    """Central differences of the learner's own loss, for every number in params."""
    h = 1e-6
    grads = {}
    for key in KEYS:
        values = params[key]
        grad = np.zeros(values.shape)
        for index in np.ndindex(values.shape):
            old = float(values[index])
            values[index] = old + h
            up = loss(params, X, y, decay)
            values[index] = old - h
            down = loss(params, X, y, decay)
            values[index] = old
            grad[index] = (up - down) / (2 * h)
        grads[key] = grad
    return grads


def test_init_params():
    """init_params(3, 5, 7) gives W1 of shape (3, 5), b1 of five zeros, W2 of shape (5,) and b2 of 0, with the weights the seed gives when they are drawn as the prompt says; a seed of 8 gives others."""
    rng = np.random.default_rng(7)
    W2 = rng.standard_normal(5) / np.sqrt(5)
    W1 = rng.standard_normal((3, 5)) / np.sqrt(3)
    expected = {"W1": W1, "b1": np.zeros(5), "W2": W2, "b2": np.array(0.0)}
    params = returned("init_params", 3, 5, 7)
    assert is_params(params, expected)
    assert same(params, expected, 1e-12)
    other = returned("init_params", 3, 5, 8)
    assert is_params(other, expected) and not np.allclose(other["W1"], expected["W1"])


def test_predict():
    """predict, with weights set by hand, gives the probabilities 0.5, 0.594 and 0.382 for three mornings, one number a morning, and 0.269, 0.350 and 0.185 once b2 is -1."""
    params = by_hand()
    z = np.array([0.0, 0.5 * np.tanh(1.0), -0.5 * np.tanh(2.0)])
    p = np.asarray(returned("predict", params, THREE), dtype=float)
    assert p.shape == (3,)
    assert np.allclose(p, sigmoid(z))
    params["b2"] = np.array(-1.0)
    p = np.asarray(returned("predict", params, THREE), dtype=float)
    assert np.allclose(p, sigmoid(z - 1.0))
    params = by_hand()
    params["b1"] = np.array([0.5, -3.0])
    p = np.asarray(returned("predict", params, THREE), dtype=float)
    h = np.tanh(THREE @ params["W1"] + params["b1"])
    assert np.allclose(p, sigmoid(h @ params["W2"]))


def test_loss():
    """loss, with weights set by hand, gives 0.693 for a morning at probability 0.5, 0.853 for the three mornings labelled 1, 0, 1, a plain float each time, and a finite number for a morning the network is sure of and wrong about."""
    params = by_hand()
    one = returned("loss", params, THREE[:1], np.array([1]))
    assert type(one) is float and abs(one - np.log(2.0)) < 1e-9
    p = sigmoid(np.array([0.0, 0.5 * np.tanh(1.0), -0.5 * np.tanh(2.0)]))
    expected = -(np.log(p[0]) + np.log(1 - p[1]) + np.log(p[2])) / 3
    assert abs(returned("loss", params, THREE, np.array([1, 0, 1])) - expected) < 1e-9
    sure = by_hand()
    sure["b2"] = np.array(800.0)
    wrong = returned("loss", sure, THREE[:1], np.array([0]))
    assert np.isfinite(wrong) and wrong > 20
    sure["b2"] = np.array(-800.0)
    wrong = returned("loss", sure, THREE[:1], np.array([1]))
    assert np.isfinite(wrong) and wrong > 20


def test_decay():
    """With a decay of 0.1, loss is larger by 0.325 for weights whose squares add up to 3.25, whatever the biases are; with a decay of 0 the weights' size changes nothing."""
    params = by_hand()
    y = np.array([1, 0, 1])
    plain = returned("loss", params, THREE, y)
    assert abs(returned("loss", params, THREE, y, 0.1) - plain - 0.325) < 1e-9
    assert abs(returned("loss", params, THREE, y, decay=0.1) - plain - 0.325) < 1e-9
    shifted = by_hand()
    shifted["b1"] = np.array([2.0, -2.0])
    shifted["b2"] = np.array(3.0)
    plain = returned("loss", shifted, THREE, y)
    assert abs(returned("loss", shifted, THREE, y, 0.1) - plain - 0.325) < 1e-9
    assert abs(returned("loss", shifted, THREE, y, 0.0) - plain) < 1e-12


def test_gradients():
    """gradients gives a dictionary shaped like params that agrees with central differences of your own loss to within a millionth: 12 mornings, weights and biases that aren't the starting ones, with a decay of 0 and of 0.05."""
    X, y = mornings(12, 31)
    for decay in (0.0, 0.05):
        params = some_params(32)
        loss = function("loss")
        grads = returned("gradients", params, X, y, decay)
        assert is_params(grads, params)
        expected = numeric(loss, some_params(32), X, y, decay)
        for key in KEYS:
            gap = float(np.max(np.abs(np.asarray(grads[key], dtype=float) - expected[key])))
            assert gap < 1e-6, (key, decay, gap)


def test_gradient_gap():
    """gradient_gap, on 10 mornings, is under a millionth when gradients is swapped for central differences of your own loss, above a ten-thousandth when those have a W1 that is a tenth too large, and leaves params as it found them."""
    X, y = mornings(10, 41)
    gradient_gap = function("gradient_gap")
    import solution

    original = getattr(solution, "gradients", None)
    loss = getattr(solution, "loss", None)
    assert callable(loss), "Define a function called loss."

    def exact(params, X, y, decay=0.0):
        return numeric(loss, copy_of(params), X, y, decay)

    def a_tenth_too_large(params, X, y, decay=0.0):
        grads = exact(params, X, y, decay)
        grads["W1"] = grads["W1"] * 1.1
        return grads

    gaps = []
    params = some_params(42)
    kept = copy_of(params)
    try:
        for swapped in (exact, a_tenth_too_large):
            solution.gradients = swapped
            with np.errstate(all="ignore"):
                gaps.append(gradient_gap(params, X, y, 0.02))
    except Exception as error:
        raise AssertionError(f"gradient_gap stopped with {type(error).__name__}: {error}") from None
    finally:
        solution.gradients = original
    assert isinstance(gaps[0], float) and 0 <= gaps[0] < 1e-6, gaps
    assert gaps[1] > 1e-4, gaps
    assert same(params, kept, 0.0)


def steps_by_hand(gradients, params, X, y, rate, batch_size, seed, epochs, halve_every, decay=0.0):
    """The parameters after each epoch, by the spec: full batches only, and a rate that halves."""
    rng = np.random.default_rng(seed)
    params = copy_of(params)
    after = []
    for epoch in range(1, epochs + 1):
        step = rate * 0.5 ** ((epoch - 1) // halve_every)
        order = rng.permutation(len(y))
        for start in range(0, len(y) - batch_size + 1, batch_size):
            rows = order[start : start + batch_size]
            grads = gradients(copy_of(params), X[rows], y[rows], decay)
            params = {key: params[key] - step * np.asarray(grads[key], dtype=float) for key in KEYS}
        after.append(params)
    return after


def test_one_step():
    """With all 30 training mornings in one batch, one epoch of train at a rate of 0.5 moves every parameter by half its gradient, with a decay of 0 and of 0.1, and the params handed in read the same afterwards."""
    X, y = mornings(30, 51)
    X_val, y_val = mornings(20, 52)
    for decay in (0.0, 0.1):
        params = some_params(53)
        kept = copy_of(params)
        grads = returned("gradients", some_params(53), X, y, decay)
        got = returned("train", params, X, y, X_val, y_val, rate=0.5, epochs=1, batch_size=30, seed=0, decay=decay, patience=5, halve_every=50)
        assert isinstance(got, (tuple, list)) and len(got) == 2
        best = got[0]
        assert is_params(best, kept)
        assert same(params, kept, 0.0)
        expected = {key: kept[key] - 0.5 * np.asarray(grads[key], dtype=float) for key in KEYS}
        assert same(best, expected), decay


def test_batches():
    """With 10 mornings in batches of 4 and a seed of 5, train's first epoch takes two steps, on the first eight rows the seeded shuffle gives, and its second epoch carries on from the same generator."""
    X, y = mornings(10, 61)
    gradients = function("gradients")
    start = some_params(62)
    after = steps_by_hand(gradients, start, X, y, 0.2, 4, 5, 2, 50)
    best, history = returned("train", some_params(62), X, y, X, y, rate=0.2, epochs=1, batch_size=4, seed=5, decay=0.0, patience=5, halve_every=50)
    assert is_params(best, start) and same(best, after[0])
    best, history = returned("train", some_params(62), X, y, X, y, rate=0.2, epochs=2, batch_size=4, seed=5, decay=0.0, patience=5, halve_every=50)
    assert isinstance(history, dict) and history.get("best_epoch") in (1, 2)
    assert is_params(best, start) and same(best, after[history["best_epoch"] - 1])


def test_halving():
    """With all 30 mornings in one batch, a rate of 0.4 and halve_every=2, the training loss after each of 5 epochs is what steps of 0.4, 0.4, 0.2, 0.2 and 0.1 times the gradient give."""
    X, y = mornings(30, 54)
    gradients = function("gradients")
    loss = function("loss")
    after = steps_by_hand(gradients, some_params(55), X, y, 0.4, 30, 0, 5, 2)
    best, history = returned("train", some_params(55), X, y, X, y, rate=0.4, epochs=5, batch_size=30, seed=0, decay=0.0, patience=50, halve_every=2)
    assert isinstance(history, dict) and "train_loss" in history and len(history["train_loss"]) == 5
    for epoch in range(5):
        assert abs(history["train_loss"][epoch] - loss(after[epoch], X, y, 0.0)) < 1e-9, epoch + 1


def test_history():
    """After 4 epochs with a patience of 50, history has 4 training losses, 4 validation losses and 4 validation accuracies, each measured after that epoch with no decay, though the training used a decay of 0.1; and stopped_epoch is 4."""
    X, y = mornings(40, 71)
    X_val, y_val = mornings(30, 74)
    loss = function("loss")
    predict = function("predict")
    best, history = returned("train", some_params(73), X, y, X_val, y_val, rate=0.1, epochs=4, batch_size=16, seed=3, decay=0.1, patience=50, halve_every=50)
    assert isinstance(history, dict)
    for key in ("train_loss", "val_loss", "val_accuracy", "best_epoch", "stopped_epoch"):
        assert key in history, key
    assert len(history["train_loss"]) == 4 and len(history["val_loss"]) == 4 and len(history["val_accuracy"]) == 4
    assert history["stopped_epoch"] == 4
    one, _ = returned("train", some_params(73), X, y, X_val, y_val, rate=0.1, epochs=1, batch_size=16, seed=3, decay=0.1, patience=50, halve_every=50)
    assert abs(history["train_loss"][0] - loss(one, X, y, 0.0)) < 1e-9
    assert abs(history["val_loss"][0] - loss(one, X_val, y_val, 0.0)) < 1e-9
    right = float(np.mean((np.asarray(predict(one, X_val)) >= 0.5) == (y_val == 1)))
    assert abs(history["val_accuracy"][0] - right) < 1e-9
    best_epoch = history["best_epoch"]
    assert best_epoch == 1 + int(np.argmin(history["val_loss"]))
    assert abs(history["val_loss"][best_epoch - 1] - loss(best, X_val, y_val, 0.0)) < 1e-9


def test_early_stopping():
    """Trained on only 24 mornings in batches of 4 at a rate of 0.6, with a patience of 3 and room for 200 epochs: train stops 3 epochs after its best epoch, well short of 200; the best epoch has the lowest validation loss of the whole run; and the params it returns give that loss."""
    X, y = mornings(24, 81)
    X_val, y_val = mornings(60, 82)
    loss = function("loss")
    best, history = returned("train", some_params(84, n_hidden=12), X, y, X_val, y_val, rate=0.6, epochs=200, batch_size=4, seed=4, decay=0.0, patience=3, halve_every=50)
    assert isinstance(history, dict)
    for key in ("train_loss", "val_loss", "best_epoch", "stopped_epoch"):
        assert key in history, key
    val = list(history["val_loss"])
    best_epoch, stopped = history["best_epoch"], history["stopped_epoch"]
    assert stopped < 200 and len(val) == stopped and len(history["train_loss"]) == stopped
    assert best_epoch == 1 + int(np.argmin(val))
    assert stopped == best_epoch + 3
    assert val[-1] > val[best_epoch - 1]
    assert abs(loss(best, X_val, y_val, 0.0) - val[best_epoch - 1]) < 1e-9


def test_same_seed():
    """The same seed gives the same history twice, and a seed of 4 in place of 3 gives another."""
    X, y = mornings(40, 91)
    X_val, y_val = mornings(30, 92)
    runs = []
    for seed in (3, 3, 4):
        _, history = returned("train", some_params(93), X, y, X_val, y_val, rate=0.1, epochs=3, batch_size=16, seed=seed, decay=0.0, patience=50, halve_every=50)
        assert isinstance(history, dict) and "train_loss" in history
        runs.append([float(value) for value in history["train_loss"]])
    assert len(runs[0]) == 3 and runs[0] == runs[1]
    assert runs[0] != runs[2]


def test_learns():
    """Started with init_params(3, 6, 5) and trained with train's own settings on 400 mornings, the model gets at least 0.85 of 200 mornings it never saw right, and its training loss ends under 0.3."""
    X, y = mornings(400, 71)
    X_val, y_val = mornings(120, 72)
    X_new, y_new = mornings(200, 73)
    params = returned("init_params", 3, 6, 5)
    best, history = returned("train", params, X, y, X_val, y_val)
    p = np.asarray(returned("predict", best, X_new), dtype=float)
    assert p.shape == (200,)
    assert float(np.mean((p >= 0.5) == (y_new == 1))) >= 0.85
    assert history["train_loss"][-1] < 0.3 < history["train_loss"][0]


def test_program():
    """Run directly, the file prints five lines: a gradient check that passes, cancellations on 88 of 400 training mornings, a run that stopped 10 epochs after its best or ran all 300, a training loss that fell, and a validation accuracy of at least 0.85 (the two-decimal numbers may differ in the last place)."""
    lines = run().splitlines()
    assert len(lines) == 5
    assert lines[0] == "gradient check: passes"
    assert lines[1] == "cancelled on 88 of 400 training mornings"
    found = re.fullmatch(r"stopped after (\d+) epochs, best at epoch (\d+)", lines[2])
    assert found, lines[2]
    stopped, best = int(found.group(1)), int(found.group(2))
    assert stopped == 300 or stopped == best + 10
    found = re.fullmatch(r"training loss (\d\.\d\d) -> (\d\.\d\d)", lines[3])
    assert found, lines[3]
    assert float(found.group(2)) < float(found.group(1))
    found = re.fullmatch(r"validation loss (\d\.\d\d), accuracy (\d\.\d\d)", lines[4])
    assert found, lines[4]
    assert float(found.group(1)) < 0.4 and float(found.group(2)) >= 0.85
