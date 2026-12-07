from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call goes through outcome().

SAMPLE_LINES = [
    "10,000.00 in the fund for 24 months",
    "No costs: 13,559.85",
    "After the platform's fee: 13,317.87, 241.98 less",
    "After the spread, in and out: 13,264.70, 53.17 less",
    "After tax on the gain: 12,611.76, 652.94 less",
    "In start-of-period money: 11,864.74, 747.02 less",
    "The fund returned +16.4% a year",
    "The investor kept +8.9% a year, after costs and inflation",
    "Costs and inflation took 47.6% of the gain",
]

LOSING_LINES = [
    "5,000.00 in the fund for 6 months",
    "No costs: 4,316.02",
    "After the platform's fee: 4,290.19, 25.83 less",
    "After the spread, in and out: 4,247.50, 42.69 less",
    "After tax on the gain: 4,247.50, 0.00 less",
    "In start-of-period money: 4,165.02, 82.48 less",
    "The fund returned -25.5% a year",
    "The investor kept -30.6% a year, after costs and inflation",
    "There was no gain for costs to take from",
]


def sample_returns():
    values = [
        10000.00, 10400.00, 10187.50, 10737.50, 11050.00,
        10762.50, 11362.50, 11802.91, 11475.75, 11853.24,
        12230.73, 12885.05, 12696.30, 13279.17, 12620.28,
        11479.89, 11885.36, 11074.42, 11644.61, 12231.95,
        12819.29, 12538.39, 13227.87, 13764.14, 13559.85,
    ]
    returns = []
    for i in range(1, len(values)):
        returns.append(values[i] / values[i - 1] - 1)
    return returns


def sample_costs():
    return {"fee": 0.009, "spread": 0.004, "tax": 0.20, "inflation": 0.031}


def losing_returns():
    return [-0.1, 0.02, -0.05, 0.01, 0.0, -0.02]


def losing_costs():
    return {"fee": 0.012, "spread": 0.01, "tax": 0.25, "inflation": 0.04}


def outcome(call, *args):
    """What a call did: ("returned", value) or ("crashed", the error's name)."""
    try:
        return ("returned", call(*args))
    except Exception as error:
        return ("crashed", type(error).__name__)


def gives(name, want, *args):
    """True when the learner's function returns a number within a millionth of want."""
    kind, got = outcome(function(name), *args)
    if kind != "returned" or isinstance(got, bool) or not isinstance(got, (int, float)):
        return False
    return abs(got - want) <= 1e-6


def test_with_no_fee():
    """with_fee with a fee of 0 gives plain growth: 1,000 through +10% and -50%, and through no returns at all."""
    assert gives("with_fee", 550.0, 1000, [0.1, -0.5], 0)
    assert gives("with_fee", 1000.0, 1000, [], 0.02)


def test_with_fee():
    """with_fee takes a twelfth of the yearly fee each month: 1,200 through twelve flat months at 12% a year, and 1,000 through two months of +10% at 6% a year."""
    assert gives("with_fee", 1063.6618460594, 1200, [0.0] * 12, 0.12)
    assert gives("with_fee", 1197.93025, 1000, [0.1, 0.1], 0.06)


def test_with_spread():
    """with_spread buys at the ask and sells at the bid: 1,010 through two flat months with no fee and a spread of 2%."""
    assert gives("with_spread", 990.0, 1010, [0.0, 0.0], 0, 0.02)
    assert gives("with_spread", 550.0, 1000, [0.1, -0.5], 0, 0)


def test_with_spread_and_fee():
    """with_spread with a fee as well: 2,020 through +50% and a flat month, a fee of 12% a year and a spread of 2%."""
    assert gives("with_spread", 2910.897, 2020, [0.5, 0.0], 0.12, 0.02)


def test_after_tax():
    """after_tax for 1,500 received on 1,000 paid at 20%, for 800 received on 1,000 paid, and for 1,000 on 1,000."""
    assert gives("after_tax", 1400.0, 1500, 1000, 0.2)
    assert gives("after_tax", 800.0, 800, 1000, 0.2)
    assert gives("after_tax", 1000.0, 1000, 1000, 0.2)


def test_in_start_money():
    """in_start_money for 1,210 after 24 months of 10% inflation, 1,100 after 6 months of 21%, and 1,000 after 7 months of none."""
    assert gives("in_start_money", 1000.0, 1210, 0.1, 24)
    assert gives("in_start_money", 1000.0, 1100, 0.21, 6)
    assert gives("in_start_money", 1000.0, 1000, 0.0, 7)


def test_kept():
    """kept gives the five amounts in order, for 2,000 through three months with every cost switched on."""
    costs = {"fee": 0.024, "spread": 0.02, "tax": 0.3, "inflation": 0.08}
    kind, got = outcome(function("kept"), 2000, [0.05, -0.02, 0.03], costs)
    assert kind == "returned"
    want = [2119.74, 2107.0469799221, 2065.3232773494, 2045.7262941446, 2006.7422222316]
    assert isinstance(got, list) and len(got) == 5
    for g, w in zip(got, want):
        assert isinstance(g, (int, float)) and abs(g - w) <= 1e-6


def test_kept_at_a_loss():
    """kept for a fund that fell: 5,000 through six months, where there is no gain to tax."""
    kind, got = outcome(function("kept"), 5000, losing_returns(), losing_costs())
    assert kind == "returned"
    want = [4316.0229, 4290.1914166878, 4247.5029448799, 4247.5029448799, 4165.0193076895]
    assert isinstance(got, list) and len(got) == 5
    for g, w in zip(got, want):
        assert isinstance(g, (int, float)) and abs(g - w) <= 1e-6


def test_yearly_rate():
    """yearly_rate for 1,000 to 1,210 in 24 months, 1,000 to 1,100 in 6 months, 2,000 to 1,800 in 12 and 500 to 500 in 5."""
    assert gives("yearly_rate", 0.1, 1000, 1210, 24)
    assert gives("yearly_rate", 0.21, 1000, 1100, 6)
    assert gives("yearly_rate", -0.1, 2000, 1800, 12)
    assert gives("yearly_rate", 0.0, 500, 500, 5)


def test_cost_lines():
    """cost_lines gives the nine lines of the sample's report, as a list."""
    got = outcome(function("cost_lines"), 10000, sample_returns(), sample_costs())
    assert got == ("returned", SAMPLE_LINES)


def test_a_fund_that_fell():
    """cost_lines for a fund that fell: 5,000 through six months, with the spec's last line for a fund with no gain."""
    got = outcome(function("cost_lines"), 5000, losing_returns(), losing_costs())
    assert got == ("returned", LOSING_LINES)


def test_leaves_arguments_alone():
    """No function changes the list of returns or the dictionary of costs it's given."""
    returns = sample_returns()
    costs = sample_costs()
    assert outcome(function("with_fee"), 1000, returns, 0.01)[0] == "returned"
    assert outcome(function("with_spread"), 1000, returns, 0.01, 0.01)[0] == "returned"
    assert outcome(function("kept"), 1000, returns, costs)[0] == "returned"
    assert outcome(function("cost_lines"), 1000, returns, costs)[0] == "returned"
    assert returns == sample_returns()
    assert costs == sample_costs()


def test_program():
    """Run directly, the file prints the sample's nine lines."""
    assert run() == "\n".join(SAMPLE_LINES) + "\n"
