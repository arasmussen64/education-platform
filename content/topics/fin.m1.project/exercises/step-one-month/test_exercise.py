from checks import function, run

PROGRAM = (
    "fundcheck: all checks passed\n"
    "Tarn Growth Fund, 2023-12 to 2025-12\n"
    "Raw closes: 80.00 to 52.70, -34.1%\n"
    "Adjusted closes: 38.86 to 52.70, +35.6%\n"
    "2024: +27.0%\n"
    "2025: +6.8%\n"
    "10,000.00 grew to 13,559.85\n"
)


def rec(month, close, dividend=0.0, split=1):
    return {"month": month, "close": close, "dividend": dividend, "split": split}


def call(name, *args):
    """The function's result, or a failed test saying how it stopped."""
    try:
        return function(name)(*args)
    except AssertionError:
        raise
    except Exception as error:
        raise AssertionError(f"{name} stopped with {type(error).__name__}: {error}") from None


def same(got, want):
    """True when got is a list of numbers that matches want to nine decimal places."""
    if not isinstance(got, list) or len(got) != len(want):
        return False
    return all(isinstance(g, (int, float)) and abs(g - w) <= 1e-9 for g, w in zip(got, want))


def rounded(got):
    """got with its numbers rounded, for a message a person can read."""
    if isinstance(got, list):
        return [round(g, 6) if isinstance(g, float) else g for g in got]
    if isinstance(got, dict):
        return {k: round(v, 6) if isinstance(v, float) else v for k, v in got.items()}
    return got


def test_plain_month():
    """monthly_returns gives one return for each record after the first, when nothing was paid or split."""
    history = [rec("2030-01", 50.0), rec("2030-02", 55.0), rec("2030-03", 44.0)]
    got = call("monthly_returns", history)
    assert same(got, [0.1, -0.2]), f"closes of 50, 55 and 44 gave {rounded(got)!r}, not [0.1, -0.2]"


def test_dividend_and_split():
    """monthly_returns counts a dividend, sees through a split, and handles both in one month."""
    got = call("monthly_returns", [rec("2030-01", 50.0), rec("2030-02", 52.0, 1.0)])
    assert same(got, [0.06]), f"50 then 52 with a dividend of 1 gave {rounded(got)!r}, not [0.06]"
    got = call("monthly_returns", [rec("2030-01", 50.0), rec("2030-02", 26.0, 0.0, 2)])
    assert same(got, [0.04]), f"50 then 26 after a 2-for-1 split gave {rounded(got)!r}, not [0.04]"
    got = call("monthly_returns", [rec("2030-01", 50.0), rec("2030-02", 26.0, 0.5, 2)])
    assert same(got, [0.06]), (
        f"50 then 26 after a 2-for-1 split, with a dividend of 0.50, gave {rounded(got)!r}, not [0.06]"
    )


def test_program():
    """Running the program prints the tests' message and the six lines about the sample fund."""
    got = run()
    assert got == PROGRAM, f"Your program printed:\n{got}"
