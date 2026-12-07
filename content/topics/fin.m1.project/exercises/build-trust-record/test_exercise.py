from pathlib import Path

from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call goes through outcome().

PROGRAM = (
    "trust: all checks passed\n"
    "Fen Lane Trust, 2024-12 to 2025-12\n"
    "2025-H1: -3.7%\n"
    "2025-H2: +15.0%\n"
    "Best month: 2025-10, +7.2%\n"
    "Worst month: 2025-05, -7.6%\n"
    "2,000.00 grew to 2,214.60\n"
)


def rec(month, close, dividend=0.0, merge=1):
    """One month-end record, as the spec describes it."""
    return {"month": month, "close": close, "dividend": dividend, "merge": merge}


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


def same_halves(got, want, within=1e-9):
    """True when got is a dictionary with want's half-years, in want's order, and want's returns."""
    if not isinstance(got, dict) or list(got) != list(want):
        return False
    return all(number(got[half]) and abs(got[half] - want[half]) <= within for half in want)


def count_asserts():
    source = Path("solution.py").read_text(encoding="utf-8")
    return sum(1 for line in source.splitlines() if line.strip().startswith(("assert ", "assert(")))


def test_plain_months():
    """monthly_returns gives one return for each record after the first: closes of 50, 55 and 44 with no dividends or merges."""
    history = [rec("2030-01", 50.0), rec("2030-02", 55.0), rec("2030-03", 44.0)]
    assert returned_numbers("monthly_returns", [0.1, -0.2], history)
    assert returned_numbers("monthly_returns", [], [rec("2030-01", 50.0)])


def test_dividends():
    """monthly_returns counts a month's dividend: a close of 40, then 41 with a dividend of 1."""
    assert returned_numbers("monthly_returns", [0.05], [rec("2030-01", 40.0), rec("2030-02", 41.0, 1.0)])


def test_merges():
    """monthly_returns sees through a share merge: 2.00 then 21.00 after a 10-to-1 merge, and 3.00 then 6.60 after a 2-to-1."""
    assert returned_numbers("monthly_returns", [0.05], [rec("2030-01", 2.0), rec("2030-02", 21.0, 0.0, 10)])
    assert returned_numbers("monthly_returns", [0.1], [rec("2030-01", 3.0), rec("2030-02", 6.6, 0.0, 2)])


def test_merge_with_dividend():
    """A dividend in the month of a merge was paid on the new shares: 2.00, then 21.00 after a 10-to-1 merge with a dividend of 1.00."""
    history = [rec("2030-01", 2.0), rec("2030-02", 21.0, 1.0, 10)]
    assert returned_numbers("monthly_returns", [0.1], history)


def test_growth_of():
    """growth_of gives the amount, then what it's worth after each return: 200 through +50%, -50% and +10%, and 1,000 through no returns at all."""
    assert returned_numbers("growth_of", [200, 300.0, 150.0, 165.0], 200, [0.5, -0.5, 0.1])
    assert returned_numbers("growth_of", [1000], 1000, [])


def test_returns_by_half():
    """returns_by_half chains the months of each half-year: May, June, July and August of one year."""
    history = [
        rec("2030-04", 100.0),
        rec("2030-05", 110.0),
        rec("2030-06", 99.0),
        rec("2030-07", 108.9),
        rec("2030-08", 108.9),
    ]
    kind, got = outcome(function("returns_by_half"), history)
    assert kind == "returned"
    assert same_halves(got, {"2030-H1": -0.01, "2030-H2": 0.1})


def test_half_edges():
    """returns_by_half for a record that runs from one December to the January after next, with a dividend and a merge in it."""
    history = [
        rec("2030-12", 20.0),
        rec("2031-01", 21.0),
        rec("2031-06", 20.0, 1.0),
        rec("2031-12", 220.0, 0.0, 10),
        rec("2032-01", 198.0),
    ]
    kind, got = outcome(function("returns_by_half"), history)
    assert kind == "returned"
    assert same_halves(got, {"2031-H1": 0.05, "2031-H2": 0.1, "2032-H1": -0.1})
    kind, got = outcome(function("returns_by_half"), [rec("2030-06", 20.0)])
    assert kind == "returned" and got == {}


def test_best_and_worst():
    """best_and_worst gives the months of the highest and the lowest return: one record with a merge in it, and one where two months tie for each."""
    history = [rec("2030-01", 2.0), rec("2030-02", 2.1), rec("2030-03", 23.1, 0.0, 10), rec("2030-04", 20.79)]
    got = outcome(function("best_and_worst"), history)
    assert got[0] == "returned" and isinstance(got[1], (tuple, list))
    assert list(got[1]) == ["2030-03", "2030-04"]
    history = [rec("2030-01", 10.0), rec("2030-02", 20.0), rec("2030-03", 10.0), rec("2030-04", 20.0), rec("2030-05", 10.0)]
    got = outcome(function("best_and_worst"), history)
    assert got[0] == "returned" and isinstance(got[1], (tuple, list))
    assert list(got[1]) == ["2030-02", "2030-03"]


def test_leaves_history_alone():
    """No function changes the history it's given, or the list of returns."""

    def fresh():
        return [rec("2030-11", 6.0), rec("2030-12", 31.5, 0.3, 5), rec("2031-01", 33.0)]

    for name in ("monthly_returns", "returns_by_half", "best_and_worst"):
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
    """test_monthly_returns has 4 or more asserts, passes, and fails when monthly_returns is swapped for one that leaves out dividends, and for one that leaves out merges."""
    assert count_asserts() >= 4
    assert outcome(function("test_monthly_returns"))[0] == "returned"

    def without_dividends(history):
        return [
            history[i]["close"] / history[i]["merge"] / history[i - 1]["close"] - 1
            for i in range(1, len(history))
        ]

    def without_merges(history):
        return [
            (history[i]["close"] + history[i]["dividend"]) / history[i - 1]["close"] - 1
            for i in range(1, len(history))
        ]

    assert swapped_in_is_caught(without_dividends)
    assert swapped_in_is_caught(without_merges)


def test_program():
    """Run directly, the file prints the tests' message and then the six lines about the sample trust."""
    assert run() == PROGRAM
