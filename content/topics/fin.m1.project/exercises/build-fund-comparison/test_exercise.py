from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call goes through outcome().

SAMPLE_LINES = [
    "Tarn Growth Fund: +16.4% a year, volatility 15.2%, worst fall 16.6%",
    "Wide Market Index: +13.7% a year, volatility 11.2%, worst fall 6.8%",
    "Harbour Bond Fund: +1.9% a year, volatility 2.5%, worst fall 1.7%",
    "",
    "Tarn Growth Fund against Wide Market Index: ahead in 17 of 24 months, correlation 0.91",
    "Tarn Growth Fund against Harbour Bond Fund: ahead in 15 of 24 months, correlation -0.40",
    "",
    "Mixes of Tarn Growth Fund and Harbour Bond Fund",
    "100% and 0%: +16.4% a year, volatility 15.2%, worst fall 16.6%",
    "75% and 25%: +12.9% a year, volatility 11.1%, worst fall 12.2%",
    "50% and 50%: +9.3% a year, volatility 7.2%, worst fall 7.7%",
    "25% and 75%: +5.6% a year, volatility 3.5%, worst fall 3.1%",
    "0% and 100%: +1.9% a year, volatility 2.5%, worst fall 1.7%",
    "Steadiest mix: 8% in Tarn Growth Fund, volatility 2.1%",
]

OTHER_LINES = [
    "Old Mill Bonds: +3.4% a year, volatility 1.0%, worst fall 0.2%",
    "Kestrel Shares: +7.6% a year, volatility 12.1%, worst fall 4.1%",
    "Fen Property: +4.0% a year, volatility 4.2%, worst fall 2.0%",
    "",
    "Kestrel Shares against Old Mill Bonds: ahead in 4 of 6 months, correlation -0.07",
    "Kestrel Shares against Fen Property: ahead in 3 of 6 months, correlation 0.03",
    "",
    "Mixes of Kestrel Shares and Old Mill Bonds",
    "100% and 0%: +7.6% a year, volatility 12.1%, worst fall 4.1%",
    "75% and 25%: +6.7% a year, volatility 9.1%, worst fall 3.0%",
    "50% and 50%: +5.7% a year, volatility 6.1%, worst fall 1.9%",
    "25% and 75%: +4.6% a year, volatility 3.1%, worst fall 0.9%",
    "0% and 100%: +3.4% a year, volatility 1.0%, worst fall 0.2%",
    "Steadiest mix: 1% in Kestrel Shares, volatility 1.0%",
]


def returns_of(values):
    return [values[i] / values[i - 1] - 1 for i in range(1, len(values))]


def sample_funds():
    return {
        "Tarn Growth Fund": returns_of([
            10000.00, 10400.00, 10187.50, 10737.50, 11050.00,
            10762.50, 11362.50, 11802.91, 11475.75, 11853.24,
            12230.73, 12885.05, 12696.30, 13279.17, 12620.28,
            11479.89, 11885.36, 11074.42, 11644.61, 12231.95,
            12819.29, 12538.39, 13227.87, 13764.14, 13559.85,
        ]),
        "Wide Market Index": returns_of([
            10000.00, 10147.00, 9845.63, 10009.07, 10183.23,
            9694.43, 10311.00, 10547.12, 10504.93, 10723.44,
            11064.44, 11372.03, 11431.17, 11870.12, 11680.20,
            11061.15, 11501.39, 11128.74, 11539.39, 11959.43,
            12516.73, 12191.30, 12781.36, 13171.19, 12930.16,
        ]),
        "Harbour Bond Fund": returns_of([
            10000.00, 10086.00, 10207.03, 10189.68, 10123.45,
            10151.79, 10079.72, 10189.58, 10183.47, 10230.31,
            10061.51, 10051.45, 10188.15, 10160.64, 10118.99,
            10215.12, 10238.61, 10319.50, 10277.19, 10257.66,
            10235.09, 10213.60, 10215.64, 10268.76, 10375.56,
        ]),
    }


def other_funds():
    return {
        "Old Mill Bonds": [0.004, 0.006, -0.002, 0.005, 0.001, 0.003],
        "Kestrel Shares": [0.05, -0.03, 0.02, 0.01, -0.04, 0.03],
        "Fen Property": [0.01, 0.01, -0.02, 0.01, 0.00, 0.01],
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
    """summary gives the yearly return of monthly returns: twelve months of +1%, six months, five months and two months."""
    assert near(summary_of([0.01] * 12).get("return"), 0.12682503013)
    assert near(summary_of([0.03, -0.02, 0.04, 0.01, -0.01, 0.02]).get("return"), 0.14632234918)
    assert near(summary_of([0.2, -0.25, 0.5, -0.2, 0.1]).get("return"), 0.51202669082)
    assert near(summary_of([-0.1, 0.05]).get("return"), -0.28781823265)


def test_summary_volatility():
    """summary gives the yearly volatility of monthly returns: four months, five months and two months."""
    assert near(summary_of([0.1, -0.1, 0.05, -0.05]).get("volatility"), 0.31622776602)
    assert near(summary_of([0.2, -0.25, 0.5, -0.2, 0.1]).get("volatility"), 1.06489436096)
    assert near(summary_of([0.01, 0.02]).get("volatility"), 0.02449489743)


def test_summary_worst_fall():
    """summary gives the worst fall for returns of +20%, -25%, +50%, -20% and +10%, for -10% then +5%, and for two rises."""
    assert near(summary_of([0.2, -0.25, 0.5, -0.2, 0.1]).get("worst fall"), 0.25)
    assert near(summary_of([-0.1, 0.05]).get("worst fall"), 0.1)
    assert near(summary_of([0.01, 0.02]).get("worst fall"), 0.0)


def test_mix_returns():
    """mix_returns for returns of +10% and -20% mixed with 0% and +10%, with a quarter, all and none of the money in the first."""
    a = [0.1, -0.2]
    b = [0.0, 0.1]
    for share, want in ((0.25, [0.025, 0.025]), (1, [0.1, -0.2]), (0, [0.0, 0.1])):
        kind, got = outcome(function("mix_returns"), a, b, share)
        assert kind == "returned" and isinstance(got, list) and len(got) == 2
        assert near(got[0], want[0]) and near(got[1], want[1])


def test_months_ahead():
    """months_ahead counts the months the first list's return was the higher one: four months, with one where the two are the same."""
    a = [0.02, -0.01, 0.03, 0.00]
    b = [0.01, -0.01, 0.04, -0.02]
    assert outcome(function("months_ahead"), a, b) == ("returned", 2)
    assert outcome(function("months_ahead"), b, a) == ("returned", 1)
    assert outcome(function("months_ahead"), a, a) == ("returned", 0)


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
    """steadiest_mix for two funds that move opposite ways, for six months of two other funds, and for a fund with one a quarter as jumpy, either way round."""
    a = [0.02, -0.02, 0.02, -0.02]
    b = [-0.01, 0.01, -0.01, 0.01]
    kind, got = outcome(function("steadiest_mix"), a, b)
    assert kind == "returned" and mix_is(got, 0.33, 0.0004)
    a = [0.05, -0.03, 0.02, 0.01, -0.04, 0.03]
    b = [0.00, 0.01, -0.01, 0.02, 0.01, -0.01]
    kind, got = outcome(function("steadiest_mix"), a, b)
    assert kind == "returned" and mix_is(got, 0.2, 0.0290654434)
    a = [0.04, -0.04, 0.06, -0.02]
    b = [0.01, -0.01, 0.015, -0.005]
    kind, got = outcome(function("steadiest_mix"), a, b)
    assert kind == "returned" and mix_is(got, 0.0, 0.04123105626)
    kind, got = outcome(function("steadiest_mix"), b, a)
    assert kind == "returned" and mix_is(got, 1.0, 0.04123105626)


def test_report_lines():
    """report_lines gives the fourteen lines of the sample's comparison, as a list."""
    got = outcome(function("report_lines"), sample_funds(), "Tarn Growth Fund", "Harbour Bond Fund")
    assert got == ("returned", SAMPLE_LINES)


def test_another_report():
    """report_lines for three other funds over six months, where the fund compared isn't the first in the dictionary."""
    got = outcome(function("report_lines"), other_funds(), "Kestrel Shares", "Old Mill Bonds")
    assert got == ("returned", OTHER_LINES)


def test_leaves_funds_alone():
    """No function changes the lists of returns or the dictionary of funds it's given."""
    funds = other_funds()
    a = funds["Kestrel Shares"]
    b = funds["Old Mill Bonds"]
    for name, args in (
        ("summary", (a,)),
        ("mix_returns", (a, b, 0.5)),
        ("months_ahead", (a, b)),
        ("correlation", (a, b)),
        ("steadiest_mix", (a, b)),
        ("report_lines", (funds, "Kestrel Shares", "Old Mill Bonds")),
    ):
        assert outcome(function(name), *args)[0] == "returned", name
        assert funds == other_funds(), name


def test_program():
    """Run directly, the file prints the sample's fourteen lines."""
    assert run() == "\n".join(SAMPLE_LINES) + "\n"
