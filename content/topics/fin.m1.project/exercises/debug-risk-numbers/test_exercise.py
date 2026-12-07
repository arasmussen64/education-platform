from checks import function, run

PROGRAM = (
    "Tarn Growth Fund against the Wide Market Index, 24 months\n"
    "Return a year: fund +16.4%, index +13.7%\n"
    "Volatility a year: fund 15.2%, index 11.2%\n"
    "Worst fall: fund 16.6%, from 2025-01 to 2025-05\n"
    "Worst fall: index 6.8%, from 2025-01 to 2025-03\n"
    "Correlation: 0.91\n"
)


def call(name, *args):
    """Call the learner's function, turning a crash into a failed test that says what happened."""
    try:
        return function(name)(*args)
    except AssertionError:
        raise
    except Exception as error:
        shown = ", ".join(repr(arg) for arg in args)
        raise AssertionError(
            f"{name}({shown}) stopped with {type(error).__name__}: {error}"
        ) from None


def near(got, want, within=1e-9):
    return isinstance(got, (int, float)) and abs(got - want) <= within


def test_yearly_return():
    """yearly_return gives the steady yearly rate for returns taken 1, 4 and 12 times a year, over a year, two years and half a year."""
    got = call("yearly_return", [0.1, 0.1], 1)
    assert near(got, 0.1), f"two yearly returns of 10% gave {got!r} a year, not 0.1"
    got = call("yearly_return", [0.2, -0.1, 0.05, 0.1], 4)
    assert near(got, 0.2474), f"four quarterly returns gave {got!r} a year, not 0.2474"
    got = call("yearly_return", [0.01] * 12, 12)
    assert near(got, 0.12682503013), f"twelve monthly returns of 1% gave {got!r} a year, not 0.126825"
    got = call("yearly_return", [0.03, -0.02, 0.04, 0.01, -0.01, 0.02], 12)
    assert near(got, 0.14632234918), f"six monthly returns gave {got!r} a year, not 0.146322"


def test_yearly_volatility():
    """yearly_volatility gives the sample standard deviation, scaled to a year, for returns taken 1, 4 and 12 times a year."""
    got = call("yearly_volatility", [0.02, 0.04, 0.09], 1)
    assert near(got, 0.03605551275), f"three yearly returns gave {got!r}, not 0.036056"
    got = call("yearly_volatility", [0.02, 0.04], 4)
    assert near(got, 0.02828427125), f"two quarterly returns gave {got!r}, not 0.028284"
    got = call("yearly_volatility", [0.1, -0.1, 0.05, -0.05], 12)
    assert near(got, 0.31622776602), f"four monthly returns gave {got!r}, not 0.316228"


def fall_is(got, fall, peak, low):
    return (
        isinstance(got, (tuple, list))
        and len(got) == 3
        and near(got[0], fall)
        and got[1] == peak
        and got[2] == low
    )


def test_worst_fall():
    """worst_fall gives the largest fall, the position of the peak it fell from and the position of its low, for four lists of values."""
    values = [100.0, 120.0, 90.0, 130.0, 104.0, 125.0]
    got = call("worst_fall", values)
    assert fall_is(got, 0.25, 1, 2), f"worst_fall({values}) gave {got!r}, not (0.25, 1, 2)"
    values = [100.0, 120.0, 90.0, 130.0, 117.0, 140.0]
    got = call("worst_fall", values)
    assert fall_is(got, 0.25, 1, 2), f"worst_fall({values}) gave {got!r}, not (0.25, 1, 2)"
    values = [80.0, 60.0, 70.0, 50.0, 90.0]
    got = call("worst_fall", values)
    assert fall_is(got, 0.375, 0, 3), f"worst_fall({values}) gave {got!r}, not (0.375, 0, 3)"
    values = [10.0, 11.0, 12.0]
    got = call("worst_fall", values)
    assert fall_is(got, 0.0, 0, 0), f"worst_fall({values}) gave {got!r}, not (0.0, 0, 0)"


def test_correlation():
    """correlation gives what its docstring promises for five pairs of lists."""
    a = [0.01, 0.03, -0.02, 0.04]
    b = [0.02, 0.01, -0.01, 0.05]
    got = call("correlation", a, a)
    assert near(got, 1.0), f"a list's correlation with itself came out as {got!r}, not 1"
    got = call("correlation", a, [-0.01, -0.03, 0.02, -0.04])
    assert near(got, -1.0), f"a list against its own opposite gave {got!r}, not -1"
    got = call("correlation", a, b)
    assert near(got, 0.83152184062), f"correlation({a}, {b}) gave {got!r}, not 0.831522"
    back = call("correlation", b, a)
    assert near(back, 0.83152184062), f"the same lists the other way round gave {back!r}, not 0.831522"
    bigger = [0.2, 0.1, -0.1, 0.5]
    got = call("correlation", a, bigger)
    assert near(got, 0.83152184062), f"correlation({a}, {bigger}) gave {got!r}, not 0.831522"


def test_program():
    """Prints the six lines the prompt shows."""
    got = run()
    assert got == PROGRAM, f"Your program printed:\n{got}"
