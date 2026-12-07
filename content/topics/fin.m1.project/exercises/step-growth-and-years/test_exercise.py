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


def test_growth_of():
    """growth_of starts with the amount and then holds what it's worth after each return."""
    got = call("growth_of", 200, [0.5, -0.5, 0.1])
    assert same(got, [200, 300.0, 150.0, 165.0]), (
        f"200 through +50%, -50% and +10% gave {rounded(got)!r}, not [200, 300.0, 150.0, 165.0]"
    )
    got = call("growth_of", 1000, [])
    assert same(got, [1000]), f"1,000 through no returns gave {rounded(got)!r}, not [1000]"


def test_returns_by_year():
    """returns_by_year chains the months of each calendar year, and gives the first record's month no return."""
    history = [rec("2030-12", 100.0), rec("2031-01", 110.0), rec("2031-02", 99.0), rec("2032-01", 108.9)]
    got = call("returns_by_year", history)
    want = {"2031": -0.01, "2032": 0.1}
    right = isinstance(got, dict) and list(got) == list(want)
    right = right and all(abs(got[year] - want[year]) <= 1e-9 for year in want)
    assert right, f"a December, two months of 2031 and a month of 2032 gave {rounded(got)!r}, not {want!r}"


def test_adjusted_closes():
    """adjusted_closes ends at the last raw close, and moves from price to price by the monthly returns."""
    history = [rec("2030-01", 60.0), rec("2030-02", 31.5, 0.0, 2), rec("2030-03", 33.075)]
    got = call("adjusted_closes", history)
    assert same(got, [30.0, 31.5, 33.075]), (
        f"60, then 31.50 after a 2-for-1 split, then 33.075 gave {rounded(got)!r}, not [30.0, 31.5, 33.075]"
    )


def test_program():
    """Running the program prints the tests' message and the six lines about the sample fund."""
    got = run()
    assert got == PROGRAM, f"Your program printed:\n{got}"
