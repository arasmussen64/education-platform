import numpy as np


def prepared_nights(n, seed):
    """Return n nights, already cleaned, joined and in standard units: X (n by 4) and y (n)."""
    rng = np.random.default_rng(seed)
    temp = 6.0 + 3.5 * rng.standard_normal(n)
    humidity = 40.0 + 60.0 * rng.random(n)
    wind = 30.0 * rng.random(n) ** 2
    cloud = rng.random(n)
    drop = 1.5 + 7.0 * (1.0 - cloud) / (1.0 + wind / 5.0) + 0.04 * (100.0 - humidity)
    low = temp - drop + 1.5 * rng.standard_normal(n)
    y = (low < 0.0).astype(int)
    X = np.column_stack(
        [(temp - 6.0) / 3.5, (humidity - 70.0) / 17.3, (wind - 10.0) / 8.9, (cloud - 0.5) / 0.29]
    )
    return X, y


def init_params(n_in, n_hidden, seed):
    """Return the network's starting weights and biases, as a dictionary."""
    rng = np.random.default_rng(seed)
    W1 = rng.standard_normal((n_in, n_hidden)) / np.sqrt(n_in)
    W2 = rng.standard_normal(n_hidden) / np.sqrt(n_hidden)
    return {"W1": W1, "b1": np.zeros(n_hidden), "W2": W2, "b2": np.array(0.0)}


def forward(params, X):
    """Return what every layer computes for X: z1, the hidden values h, and the probabilities p."""
    z1 = X @ params["W1"] + params["b1"]
    h = np.maximum(z1, 0.0)
    z2 = h @ params["W2"] + params["b2"]
    p = 1.0 / (1.0 + np.exp(-z2))
    return z1, h, p


def predict(params, X):
    """Return the probability of frost for every row of X."""
    return forward(params, X)[2]


def loss(params, X, y, decay=0.0):
    """Return the mean cross-entropy on X and y, plus the weight-decay penalty."""
    p = np.clip(predict(params, X), 1e-12, 1 - 1e-12)
    data = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
    penalty = 0.5 * decay * sum(np.sum(params[key] ** 2) for key in params)
    return float(data + penalty)


def gradients(params, X, y, decay=0.0):
    """Return the gradient of the loss for every parameter, as a dictionary with the same keys."""
    z1, h, p = forward(params, X)
    dz2 = (p - y) / len(y)
    dh = np.outer(dz2, params["W2"])
    dz1 = dh * (z1 > 0)
    return {
        "W1": X.T @ dz1 + decay * params["W1"],
        "b1": dz1.sum(axis=0) + decay * params["b1"],
        "W2": h.T @ dz2 + decay * params["W2"],
        "b2": np.array(dz2.sum() + decay * params["b2"]),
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


def train(params, X_train, y_train, X_val, y_val, rate=0.1, epochs=300, batch_size=32, seed=0, decay=0.0, patience=10):
    """Train by mini-batch gradient descent with early stopping. Return (best params, history)."""
    params = copy_of(params)
    best = copy_of(params)
    rng = np.random.default_rng(seed)
    history = {"train_loss": [], "val_loss": [], "best_epoch": 0, "stopped_epoch": 0}
    n = len(y_train)
    for epoch in range(1, epochs + 1):
        order = rng.permutation(n)
        for start in range(0, n, batch_size):
            rows = order[start : start + batch_size]
            grads = gradients(params, X_train[rows], y_train[rows], decay)
            for key in params:
                params[key] = params[key] - rate * grads[key]
        history["train_loss"].append(loss(params, X_train, y_train))
        history["val_loss"].append(loss(params, X_val, y_val))
        history["stopped_epoch"] = epoch
        if epoch == 1 or history["val_loss"][-1] < history["val_loss"][history["best_epoch"] - 1]:
            history["best_epoch"] = epoch
            best = copy_of(params)
        elif epoch - history["best_epoch"] >= patience:
            break
    return best, history


def main():
    """Check the gradients, train on the station's nights, and say how it went."""
    X_train, y_train = prepared_nights(480, seed=1)
    X_val, y_val = prepared_nights(160, seed=2)
    params = init_params(4, 8, seed=3)
    gap = gradient_gap(params, X_train[:20], y_train[:20], decay=0.01)
    print("gradient check:", "passes" if gap < 1e-6 else "fails")
    print(f"frost on {int(y_train.sum())} of {len(y_train)} training nights")
    best, history = train(params, X_train, y_train, X_val, y_val)
    best_epoch = history["best_epoch"]
    print(f"stopped after {history['stopped_epoch']} epochs, best at epoch {best_epoch}")
    print(f"training loss {history['train_loss'][0]:.2f} -> {history['train_loss'][best_epoch - 1]:.2f}")
    accuracy = np.mean((predict(best, X_val) >= 0.5) == (y_val == 1))
    print(f"validation loss {loss(best, X_val, y_val):.2f}, accuracy {accuracy:.2f}")


if __name__ == "__main__":
    main()
