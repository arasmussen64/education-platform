from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call goes through outcome().

SAMPLE_LINES = [
    "Calder Mills: +6.0% a year, volatility 12.0%, worst quarter -9.5%",
    "Old Mill Bonds: +2.4% a year, volatility 1.2%, worst quarter -0.4%",
    "Rook Lane Trust: +4.1% a year, volatility 6.8%, worst quarter -6.0%",
    "",
    "Calder Mills against Old Mill Bonds: behind in 3 of 8 quarters, correlation -0.60",
    "Calder Mills against Rook Lane Trust: behind in 3 of 8 quarters, correlation 0.98",
    "",
    "Mixes of Calder Mills and Old Mill Bonds, left alone",
    "0% and 100%: +2.4% a year, volatility 1.2%, worst quarter -0.4%",
    "20% and 80%: +3.1% a year, volatility 2.1%, worst quarter -1.1%",
    "40% and 60%: +3.9% a year, volatility 4.6%, worst quarter -3.3%",
    "60% and 40%: +4.6% a year, volatility 7.1%, worst quarter -5.5%",
    "80% and 20%: +5.3% a year, volatility 9.6%, worst quarter -7.5%",
    "100% and 0%: +6.0% a year, volatility 12.0%, worst quarter -9.5%",
    "Steadiest mix: 10% in Calder Mills at the start, volatility 1.1%",
]

OTHER_LINES = [
    "Ash Utilities: +4.0% a year, volatility 4.2%, worst quarter -1.0%",
    "Moor Gilt Fund: +1.1% a year, volatility 0.7%, worst quarter -0.2%",
    "Wren Tech: +6.0% a year, volatility 11.2%, worst quarter -6.0%",
    "",
    "Wren Tech against Ash Utilities: behind in 1 of 5 quarters, correlation 0.08",
    "Wren Tech against Moor Gilt Fund: behind in 2 of 5 quarters, correlation -0.29",
    "",
    "Mixes of Wren Tech and Moor Gilt Fund, left alone",
    "0% and 100%: +1.1% a year, volatility 0.7%, worst quarter -0.2%",
    "20% and 80%: +2.1% a year, volatility 2.2%, worst quarter -0.8%",
    "40% and 60%: +3.1% a year, volatility 4.5%, worst quarter -2.2%",
    "60% and 40%: +4.1% a year, volatility 6.7%, worst quarter -3.5%",
    "80% and 20%: +5.1% a year, volatility 9.0%, worst quarter -4.8%",
    "100% and 0%: +6.0% a year, volatility 11.2%, worst quarter -6.0%",
    "Steadiest mix: 0% in Wren Tech at the start, volatility 0.7%",
]


def sample_funds():
    return {
        "Calder Mills": [0.062, -0.041, 0.035, 0.080, -0.095, 0.054, 0.047, -0.012],
        "Rook Lane Trust": [0.031, -0.012, 0.018, 0.044, -0.060, 0.039, 0.021, 0.004],
        "Old Mill Bonds": [0.008, 0.011, -0.004, 0.006, 0.013, -0.002, 0.007, 0.009],
    }


def other_funds():
    return {
        "Wren Tech": [0.09, -0.06, 0.04, 0.02, -0.01],
        "Ash Utilities": [0.01, 0.02, 0.04, -0.01, -0.01],
        "Moor Gilt Fund": [0.004, 0.006, -0.002, 0.005, 0.001],
    }


def outcome(call, *args):
    """What a call did: ("returned", value) or ("crashed", the error's name)."""
    try:
        return ("returned", call(*args))
    except Exception as error:
        return ("crashed", type(error).__name__)


def number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def near(got, want, within=1e-9):
    return number(got) and abs(got - want) <= within


def gives(name, want, *args):
    """True when the learner's function returns a number within a billionth of want."""
    kind, got = outcome(function(name), *args)
    return kind == "returned" and near(got, want)


def summary_of(returns):
    """The learner's summary of these returns, or {} when it isn't a dictionary."""
    kind, got = outcome(function("summary"), returns)
    return got if kind == "returned" and isinstance(got, dict) else {}


def test_summary_return():
    """summary gives the yearly return of quarterly returns: four quarters of +2%, two quarters, and eight quarters."""
    assert near(summary_of([0.02, 0.02, 0.02, 0.02]).get("return"), 0.08243216)
    assert near(summary_of([0.1, -0.05]).get("return"), 0.092025)
    assert near(summary_of([0.03, -0.02, 0.04, 0.01, -0.01, 0.02, 0.0, 0.05]).get("return"), 0.06028187997)


def test_summary_volatility():
    """summary gives the yearly volatility of quarterly returns: two quarters, eight quarters, and four quarters that are all the same."""
    assert near(summary_of([0.1, -0.05]).get("volatility"), 0.21213203436)
    assert near(summary_of([0.03, -0.02, 0.04, 0.01, -0.01, 0.02, 0.0, 0.05]).get("volatility"), 0.04898979486)
    assert near(summary_of([0.02, 0.02, 0.02, 0.02]).get("volatility"), 0.0)


def test_summary_worst_quarter():
    """summary gives the worst quarter's return: for +10% then -5%, for eight quarters, and for four quarters that all rose."""
    assert near(summary_of([0.1, -0.05]).get("worst quarter"), -0.05)
    assert near(summary_of([0.03, -0.02, 0.04, 0.01, -0.01, 0.02, 0.0, 0.05]).get("worst quarter"), -0.02)
    assert near(summary_of([0.02, 0.03, 0.02, 0.04]).get("worst quarter"), 0.02)


def test_mix_returns():
    """mix_returns for a mix left alone: half in something that doubles and then stands still, and half in something that doubles and then rises by half, the rest in something that never moves."""
    flat = [0.0, 0.0]
    for a, share, want in (
        ([1.0, 0.0], 0.5, [0.5, 0.0]),
        ([1.0, 0.5], 0.5, [0.5, 1 / 3]),
        ([1.0, 0.5], 1, [1.0, 0.5]),
        ([1.0, 0.5], 0, [0.0, 0.0]),
    ):
        kind, got = outcome(function("mix_returns"), a, flat, share)
        assert kind == "returned" and isinstance(got, list) and len(got) == 2
        assert near(got[0], want[0]) and near(got[1], want[1])


def test_quarters_behind():
    """quarters_behind counts the quarters the first list's return was the lower one: four quarters, with one where the two are the same."""
    a = [0.02, -0.01, 0.03, 0.00]
    b = [0.01, -0.01, 0.04, -0.02]
    assert outcome(function("quarters_behind"), a, b) == ("returned", 1)
    assert outcome(function("quarters_behind"), b, a) == ("returned", 2)
    assert outcome(function("quarters_behind"), a, a) == ("returned", 0)


def test_correlation():
    """correlation for a list with itself, with its opposite, with another list either way round, and with that list ten times bigger."""
    a = [0.01, 0.03, -0.02, 0.04]
    b = [0.02, 0.01, -0.01, 0.05]
    assert gives("correlation", 1.0, a, a)
    assert gives("correlation", -1.0, a, [-0.01, -0.03, 0.02, -0.04])
    assert gives("correlation", 0.83152184062, a, b)
    assert gives("correlation", 0.83152184062, b, a)
    assert gives("correlation", 0.83152184062, a, [0.2, 0.1, -0.1, 0.5])


def mix_is(got, share, volatility):
    return (
        isinstance(got, (tuple, list))
        and len(got) == 2
        and near(got[0], share)
        and near(got[1], volatility)
    )


def test_steadiest_mix():
    """steadiest_mix for two that move opposite ways, for six quarters of two others, for one a quarter as jumpy as the other, either way round, and for two that never move."""
    a = [0.02, -0.02, 0.02, -0.02]
    b = [-0.01, 0.01, -0.01, 0.01]
    kind, got = outcome(function("steadiest_mix"), a, b)
    assert kind == "returned" and mix_is(got, 0.3, 0.00209314107)
    a = [0.05, -0.03, 0.02, 0.01, -0.04, 0.03]
    b = [0.00, 0.01, -0.01, 0.02, 0.01, -0.01]
    kind, got = outcome(function("steadiest_mix"), a, b)
    assert kind == "returned" and mix_is(got, 0.2, 0.01684099994)
    a = [0.04, -0.04, 0.06, -0.02]
    b = [0.01, -0.01, 0.015, -0.005]
    kind, got = outcome(function("steadiest_mix"), a, b)
    assert kind == "returned" and mix_is(got, 0.0, 0.02380476143)
    kind, got = outcome(function("steadiest_mix"), b, a)
    assert kind == "returned" and mix_is(got, 1.0, 0.02380476143)
    still = [0.0, 0.0, 0.0]
    kind, got = outcome(function("steadiest_mix"), still, still)
    assert kind == "returned" and mix_is(got, 1.0, 0.0)


def test_report_lines():
    """report_lines gives the fifteen lines of the sample's comparison, as a list."""
    got = outcome(function("report_lines"), sample_funds(), "Calder Mills", "Old Mill Bonds")
    assert got == ("returned", SAMPLE_LINES)


def test_another_report():
    """report_lines for three other investments over five quarters."""
    got = outcome(function("report_lines"), other_funds(), "Wren Tech", "Moor Gilt Fund")
    assert got == ("returned", OTHER_LINES)


def test_leaves_funds_alone():
    """No function changes the lists of returns or the dictionary it's given, or the order of its names."""
    funds = other_funds()
    a = funds["Wren Tech"]
    b = funds["Moor Gilt Fund"]
    for name, args in (
        ("summary", (a,)),
        ("mix_returns", (a, b, 0.5)),
        ("quarters_behind", (a, b)),
        ("correlation", (a, b)),
        ("steadiest_mix", (a, b)),
        ("report_lines", (funds, "Wren Tech", "Moor Gilt Fund")),
    ):
        assert outcome(function(name), *args)[0] == "returned", name
        assert funds == other_funds(), name
        assert list(funds) == list(other_funds()), name


def test_program():
    """Run directly, the file prints the sample's fifteen lines."""
    assert run() == "\n".join(SAMPLE_LINES) + "\n"
