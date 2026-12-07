from pathlib import Path

from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call goes through outcome().

PROGRAM = (
    "shares: all checks passed\n"
    "Kestrel Mills, 2023-Q4 to 2025-Q4\n"
    "Raw prices: 12.40 to 9.85, -20.6%\n"
    "Rebased prices: 100.00 to 126.58, +26.6%\n"
    "2024: +17.0%\n"
    "2025: +8.2%\n"
    "5,000.00 grew to 6,328.99\n"
)


def rec(quarter, price, payout=0.0, bonus=0):
    """One quarter-end record, as the spec describes it."""
    return {"quarter": quarter, "price": price, "payout": payout, "bonus": bonus}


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


def test_plain_quarters():
    """quarterly_returns gives the returns oldest first from a record that is newest first: prices of 50, then 55, then 44, with no payouts or bonus shares."""
    record = [rec("2030-Q3", 44.0), rec("2030-Q2", 55.0), rec("2030-Q1", 50.0)]
    assert returned_numbers("quarterly_returns", [0.1, -0.2], record)
    assert returned_numbers("quarterly_returns", [], [rec("2030-Q1", 50.0)])


def test_payouts():
    """quarterly_returns counts a quarter's payout: a price of 40, then 41 with a payout of 1."""
    record = [rec("2030-Q2", 41.0, 1.0), rec("2030-Q1", 40.0)]
    assert returned_numbers("quarterly_returns", [0.05], record)


def test_bonus_shares():
    """quarterly_returns counts bonus shares: 10 then 8 with one extra share for every two, and 10 then 5.50 with one extra for every one."""
    assert returned_numbers("quarterly_returns", [0.2], [rec("2030-Q2", 8.0, 0.0, 0.5), rec("2030-Q1", 10.0)])
    assert returned_numbers("quarterly_returns", [0.1], [rec("2030-Q2", 5.5, 0.0, 1), rec("2030-Q1", 10.0)])


def test_bonus_with_payout():
    """A payout in a quarter with bonus shares was paid before they arrived: 10, then 8 with one extra for every two and a payout of 0.50."""
    record = [rec("2030-Q2", 8.0, 0.5, 0.5), rec("2030-Q1", 10.0)]
    assert returned_numbers("quarterly_returns", [0.25], record)


def test_growth_of():
    """growth_of gives the amount, then what it's worth after each return: 200 through +50%, -50% and +10%, and 1,000 through no returns at all."""
    assert returned_numbers("growth_of", [200, 300.0, 150.0, 165.0], 200, [0.5, -0.5, 0.1])
    assert returned_numbers("growth_of", [1000], 1000, [])


def test_returns_by_year():
    """returns_by_year chains the quarters of each year, oldest year first: a last quarter, two quarters of the next year and one of the year after."""
    record = [rec("2032-Q1", 108.9), rec("2031-Q2", 99.0), rec("2031-Q1", 110.0), rec("2030-Q4", 100.0)]
    kind, got = outcome(function("returns_by_year"), record)
    assert kind == "returned"
    assert same_years(got, {"2031": -0.01, "2032": 0.1})
    kind, got = outcome(function("returns_by_year"), [rec("2030-Q2", 20.0)])
    assert kind == "returned" and got == {}


def test_rebased_prices():
    """rebased_prices starts at 100 and moves by the quarterly returns, oldest first: a record with bonus shares, and a record of one quarter."""
    record = [rec("2030-Q3", 33.075), rec("2030-Q2", 31.5, 0.0, 1), rec("2030-Q1", 60.0)]
    assert returned_numbers("rebased_prices", [100, 105.0, 110.25], record)
    assert returned_numbers("rebased_prices", [100], [rec("2030-Q1", 7.5)])


def test_leaves_record_alone():
    """No function changes the record it's given, or its order, or the list of returns."""

    def fresh():
        return [rec("2031-Q1", 33.0), rec("2030-Q4", 31.5, 0.3, 1), rec("2030-Q3", 60.0)]

    for name in ("quarterly_returns", "returns_by_year", "rebased_prices"):
        record = fresh()
        assert outcome(function(name), record)[0] == "returned", name
        assert record == fresh(), name
    returns = [0.5, -0.5]
    assert outcome(function("growth_of"), 100, returns)[0] == "returned"
    assert returns == [0.5, -0.5]


def swapped_in_is_caught(replacement):
    """True when test_quarterly_returns fails once quarterly_returns is swapped for the replacement."""
    test = function("test_quarterly_returns")
    import solution

    original = solution.quarterly_returns
    solution.quarterly_returns = replacement
    try:
        test()
    except AssertionError:
        return True
    except Exception:
        # A test that crashes on a wrong answer has noticed it too.
        return True
    finally:
        solution.quarterly_returns = original
    return False


def test_tests():
    """test_quarterly_returns has 4 or more asserts, passes, and fails when quarterly_returns is swapped for one that leaves out payouts, and for one that leaves out bonus shares."""
    assert count_asserts() >= 4
    assert outcome(function("test_quarterly_returns"))[0] == "returned"

    def without_payouts(record):
        old = record[::-1]
        return [(1 + old[i]["bonus"]) * old[i]["price"] / old[i - 1]["price"] - 1 for i in range(1, len(old))]

    def without_bonus(record):
        old = record[::-1]
        return [(old[i]["price"] + old[i]["payout"]) / old[i - 1]["price"] - 1 for i in range(1, len(old))]

    assert swapped_in_is_caught(without_payouts)
    assert swapped_in_is_caught(without_bonus)


def test_program():
    """Run directly, the file prints the tests' message and then the six lines about the sample company."""
    assert run() == PROGRAM
