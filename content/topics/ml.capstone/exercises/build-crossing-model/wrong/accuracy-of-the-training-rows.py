import numpy as np


def prepared_mornings(n, seed):
    """Return n mornings, already cleaned, joined and in standard units: X (n by 3) and y (n)."""
    rng = np.random.default_rng(seed)
    wind = np.abs(28.0 + 16.0 * rng.standard_normal(n))
    wave = np.abs(0.045 * wind + 0.5 * rng.standard_normal(n))
    visibility = 20.0 * rng.random(n)
    rough = np.maximum(wave - 2.0, 0.0) + np.maximum(wind - 50.0, 0.0) / 10.0 + np.maximum(3.0 - visibility, 0.0) / 3.0
    y = (rough + 0.18 * rng.standard_normal(n) > 0.3).astype(int)
    X = np.column_stack([(wind - 28.0) / 16.0, (wave - 1.3) / 0.85, (visibility - 10.0) / 5.8])
    return X, y


def init_params(n_in, n_hidden, seed):
    """Return the network's starting weights and biases, as a dictionary."""
    rng = np.random.default_rng(seed)
    W2 = rng.standard_normal(n_hidden) / np.sqrt(n_hidden)
    W1 = rng.standard_normal((n_in, n_hidden)) / np.sqrt(n_in)
    return {"W1": W1, "b1": np.zeros(n_hidden), "W2": W2, "b2": np.array(0.0)}


def forward(params, X):
    """Return the hidden values h and the probabilities p for X."""
    h = np.tanh(X @ params["W1"] + params["b1"])
    z2 = h @ params["W2"] + params["b2"]
    p = 1.0 / (1.0 + np.exp(-z2))
    return h, p


def predict(params, X):
    """Return the probability of a cancelled crossing for every row of X."""
    return forward(params, X)[1]


def loss(params, X, y, decay=0.0):
    """Return the mean cross-entropy on X and y, plus the weight-decay penalty."""
    p = np.clip(predict(params, X), 1e-12, 1 - 1e-12)
    data = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
    penalty = decay * (np.sum(params["W1"] ** 2) + np.sum(params["W2"] ** 2))
    return float(data + penalty)


def gradients(params, X, y, decay=0.0):
    """Return the gradient of the loss for every parameter, as a dictionary with the same keys."""
    h, p = forward(params, X)
    dz2 = (p - y) / len(y)
    dz1 = np.outer(dz2, params["W2"]) * (1.0 - h**2)
    return {
        "W1": X.T @ dz1 + 2.0 * decay * params["W1"],
        "b1": dz1.sum(axis=0),
        "W2": h.T @ dz2 + 2.0 * decay * params["W2"],
        "b2": np.array(dz2.sum()),
    }


def gradient_gap(params, X, y, decay=0.0):
    """Return the largest gap between gradients() and central differences, over every number in params."""
    h = 1e-6
    grads = gradients(params, X, y, decay)
    worst = 0.0
    for key in params:
        values = params[key]
        for index in np.ndindex(values.shape):
            old = values[index]
            values[index] = old + h
            up = loss(params, X, y, decay)
            values[index] = old - h
            down = loss(params, X, y, decay)
            values[index] = old
            worst = max(worst, abs((up - down) / (2 * h) - grads[key][index]))
    return float(worst)


def copy_of(params):
    """Return a dictionary with a copy of every array, so later steps can't change it."""
    return {key: params[key].copy() for key in params}


def accuracy(params, X, y):
    """Return the share of rows whose forecast, at a probability of 0.5 or more, matches y."""
    return float(np.mean((predict(params, X) >= 0.5) == (y == 1)))


def train(params, X_train, y_train, X_val, y_val, rate=0.2, epochs=300, batch_size=16, seed=0, decay=0.0, patience=10, halve_every=50):
    """Train by mini-batch gradient descent with a rate that halves, and early stopping. Return (best params, history)."""
    params = copy_of(params)
    best = copy_of(params)
    rng = np.random.default_rng(seed)
    history = {"train_loss": [], "val_loss": [], "val_accuracy": [], "best_epoch": 0, "stopped_epoch": 0}
    n = len(y_train)
    for epoch in range(1, epochs + 1):
        step = rate * 0.5 ** ((epoch - 1) // halve_every)
        order = rng.permutation(n)
        for start in range(0, n - batch_size + 1, batch_size):
            rows = order[start : start + batch_size]
            grads = gradients(params, X_train[rows], y_train[rows], decay)
            for key in params:
                params[key] = params[key] - step * grads[key]
        history["train_loss"].append(loss(params, X_train, y_train))
        history["val_loss"].append(loss(params, X_val, y_val))
        history["val_accuracy"].append(accuracy(params, X_train, y_train))
        history["stopped_epoch"] = epoch
        if epoch == 1 or history["val_loss"][-1] < history["val_loss"][history["best_epoch"] - 1]:
            history["best_epoch"] = epoch
            best = copy_of(params)
        elif epoch - history["best_epoch"] >= patience:
            break
    return best, history


def main():
    """Check the gradients, train on the harbour's mornings, and say how it went."""
    X_train, y_train = prepared_mornings(400, seed=1)
    X_val, y_val = prepared_mornings(120, seed=2)
    params = init_params(3, 6, seed=3)
    gap = gradient_gap(params, X_train[:20], y_train[:20], decay=0.01)
    print("gradient check:", "passes" if gap < 1e-6 else "fails")
    print(f"cancelled on {int(y_train.sum())} of {len(y_train)} training mornings")
    best, history = train(params, X_train, y_train, X_val, y_val)
    best_epoch = history["best_epoch"]
    print(f"stopped after {history['stopped_epoch']} epochs, best at epoch {best_epoch}")
    print(f"training loss {history['train_loss'][0]:.2f} -> {history['train_loss'][best_epoch - 1]:.2f}")
    print(f"validation loss {history['val_loss'][best_epoch - 1]:.2f}, accuracy {history['val_accuracy'][best_epoch - 1]:.2f}")


if __name__ == "__main__":
    main()
