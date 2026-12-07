from pathlib import Path

from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call goes through outcome() and every comparison through
# same_numbers(), which answers False for anything that isn't a list of numbers.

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
    """One month-end record, as the spec describes it."""
    return {"month": month, "close": close, "dividend": dividend, "split": split}


def outcome(call, *args):
    """What a call did: ("returned", value) or ("crashed", the error's name)."""
    try:
        return ("returned", call(*args))
    except Exception as error:
        return ("crashed", type(error).__name__)


def number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def same_numbers(got, want, within=1e-9):
    """True when got is a list of numbers that matches want, one for one."""
    if not isinstance(got, list) or len(got) != len(want):
        return False
    return all(number(g) and abs(g - w) <= within for g, w in zip(got, want))


def returned_numbers(name, want, *args):
    """True when the learner's function returns the list of numbers in want."""
    kind, got = outcome(function(name), *args)
    return kind == "returned" and same_numbers(got, want)


def same_years(got, want, within=1e-9):
    """True when got is a dictionary with want's years, in want's order, and want's returns."""
    if not isinstance(got, dict) or list(got) != list(want):
        return False
    return all(number(got[year]) and abs(got[year] - want[year]) <= within for year in want)


def count_asserts():
    source = Path("solution.py").read_text(encoding="utf-8")
    return sum(1 for line in source.splitlines() if line.strip().startswith(("assert ", "assert(")))


def test_plain_months():
    """monthly_returns gives one return for each record after the first: closes of 50, 55 and 44 with no dividends or splits."""
    history = [rec("2030-01", 50.0), rec("2030-02", 55.0), rec("2030-03", 44.0)]
    assert returned_numbers("monthly_returns", [0.1, -0.2], history)
    assert returned_numbers("monthly_returns", [], [rec("2030-01", 50.0)])


def test_dividends():
    """monthly_returns counts a month's dividend: a close of 40, then 41 with a dividend of 1, then 40.18 with a dividend of 0.82."""
    history = [rec("2030-01", 40.0), rec("2030-02", 41.0, 1.0), rec("2030-03", 40.18, 0.82)]
    assert returned_numbers("monthly_returns", [0.05, 0.0], history)


def test_splits():
    """monthly_returns sees through a split: 60 then 31.50 after a 2-for-1, and 90 then 33 after a 3-for-1."""
    history = [rec("2030-01", 60.0), rec("2030-02", 31.5, 0.0, 2)]
    assert returned_numbers("monthly_returns", [0.05], history)
    history = [rec("2030-01", 90.0), rec("2030-02", 33.0, 0.0, 3), rec("2030-03", 36.3)]
    assert returned_numbers("monthly_returns", [0.1, 0.1], history)


def test_split_with_dividend():
    """A dividend in the month of a split was paid on the new shares: 50, then 26 after a 2-for-1 with a dividend of 0.50."""
    history = [rec("2030-01", 50.0), rec("2030-02", 26.0, 0.5, 2)]
    assert returned_numbers("monthly_returns", [0.06], history)


def test_growth_of():
    """growth_of gives the amount, then what it's worth after each return: 200 through +50%, -50% and +10%, and 1,000 through no returns at all."""
    assert returned_numbers("growth_of", [200, 300.0, 150.0, 165.0], 200, [0.5, -0.5, 0.1])
    assert returned_numbers("growth_of", [1000], 1000, [])


def test_returns_by_year():
    """returns_by_year chains the months of each calendar year: a December, two months of one year and a month of the next."""
    history = [rec("2030-12", 100.0), rec("2031-01", 110.0), rec("2031-02", 99.0), rec("2032-01", 108.9)]
    kind, got = outcome(function("returns_by_year"), history)
    assert kind == "returned"
    assert same_years(got, {"2031": -0.01, "2032": 0.1})


def test_year_edges():
    """returns_by_year for a record that starts in the middle of a year, with a dividend and a split in it."""
    history = [
        rec("2030-06", 20.0),
        rec("2030-07", 21.0),
        rec("2030-12", 20.0, 1.0),
        rec("2031-01", 11.0, 0.0, 2),
        rec("2031-02", 9.9),
    ]
    kind, got = outcome(function("returns_by_year"), history)
    assert kind == "returned"
    assert same_years(got, {"2030": 0.05, "2031": -0.01})
    kind, got = outcome(function("returns_by_year"), [rec("2030-06", 20.0)])
    assert kind == "returned" and got == {}


def test_adjusted_closes():
    """adjusted_closes ends at the last raw close and moves by the monthly returns: a record with a split, and one with a dividend."""
    history = [rec("2030-01", 60.0), rec("2030-02", 31.5, 0.0, 2), rec("2030-03", 33.075)]
    assert returned_numbers("adjusted_closes", [30.0, 31.5, 33.075], history)
    history = [rec("2030-01", 40.0), rec("2030-02", 42.0, 2.0), rec("2030-03", 46.2)]
    assert returned_numbers("adjusted_closes", [38.181818181818, 42.0, 46.2], history)
    assert returned_numbers("adjusted_closes", [7.5], [rec("2030-01", 7.5)])


def test_leaves_history_alone():
    """No function changes the history it's given, or the list of returns."""

    def fresh():
        return [rec("2030-11", 60.0), rec("2030-12", 31.5, 0.3, 2), rec("2031-01", 33.0)]

    for name in ("monthly_returns", "returns_by_year", "adjusted_closes"):
        history = fresh()
        assert outcome(function(name), history)[0] == "returned", name
        assert history == fresh(), name
    returns = [0.5, -0.5]
    assert outcome(function("growth_of"), 100, returns)[0] == "returned"
    assert returns == [0.5, -0.5]


def swapped_in_is_caught(replacement):
    """True when test_monthly_returns fails once monthly_returns is swapped for the replacement."""
    test = function("test_monthly_returns")
    import solution

    original = solution.monthly_returns
    solution.monthly_returns = replacement
    try:
        test()
    except AssertionError:
        return True
    except Exception:
        # A test that crashes on a wrong answer has noticed it too.
        return True
    finally:
        solution.monthly_returns = original
    return False


def test_tests():
    """test_monthly_returns has 4 or more asserts, passes, and fails when monthly_returns is swapped for one that leaves out dividends, and for one that leaves out splits."""
    assert count_asserts() >= 4
    assert outcome(function("test_monthly_returns"))[0] == "returned"

    def without_dividends(history):
        return [
            history[i]["split"] * history[i]["close"] / history[i - 1]["close"] - 1
            for i in range(1, len(history))
        ]

    def without_splits(history):
        return [
            (history[i]["close"] + history[i]["dividend"]) / history[i - 1]["close"] - 1
            for i in range(1, len(history))
        ]

    assert swapped_in_is_caught(without_dividends)
    assert swapped_in_is_caught(without_splits)


def test_program():
    """Run directly, the file prints the tests' message and then the six lines about the sample fund."""
    assert run() == PROGRAM
