from checks import function, run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7). Each test checks one part of the
# program, so a failure points at the skill behind it (test_skills in
# exercise.yaml, ADR-0012). A hidden test must fail with an assert and never
# crash, so every call goes through outcome().

SAMPLE_LINES = [
    "20,000.00 in the fund for 8 quarters",
    "No costs: 21,448.41",
    "After the entry charge: 21,019.44, 2.0% less",
    "After the adviser's fee: 20,812.71, 1.0% less",
    "After tax on the gain: 20,734.53, 0.4% less",
    "In start-of-period money: 19,794.30, 4.5% less",
    "The fund returned +3.56% a year",
    "The saver kept -0.52% a year, after costs and inflation",
    "The saver ended 205.70 behind where they started",
]

OTHER_LINES = [
    "8,000.00 in the fund for 4 quarters",
    "No costs: 9,779.62",
    "After the entry charge: 9,681.82, 1.0% less",
    "After the adviser's fee: 9,639.32, 0.4% less",
    "After tax on the gain: 9,023.59, 6.4% less",
    "In start-of-period money: 9,498.52, -5.3% less",
    "The fund returned +22.25% a year",
    "The saver kept +18.73% a year, after costs and inflation",
    "The saver ended 1,498.52 ahead of where they started",
]


def sample_returns():
    return [0.021, -0.008, 0.015, 0.012, -0.019, 0.024, 0.017, 0.009]


def sample_costs():
    return {"entry": 0.02, "fee": 25.00, "tax": 0.25, "allowance": 500, "index_start": 240.0, "index_end": 251.4}


def other_returns():
    return [0.1, 0.05, -0.02, 0.08]


def other_costs():
    return {"entry": 0.01, "fee": 10.0, "tax": 0.4, "allowance": 100, "index_start": 200.0, "index_end": 190.0}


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


def five_amounts(got, want):
    if not isinstance(got, list) or len(got) != 5:
        return False
    return all(isinstance(g, (int, float)) and abs(g - w) <= 1e-6 for g, w in zip(got, want))


def test_with_no_fee():
    """with_fee with a fee of 0 gives plain growth: 1,000 through +10% and -50%, and through no returns at all."""
    assert gives("with_fee", 550.0, 1000, [0.1, -0.5], 0)
    assert gives("with_fee", 1000.0, 1000, [], 25)


def test_with_fee():
    """with_fee takes the flat fee after each quarter: 1,000 through two quarters of +10% with a fee of 10."""
    assert gives("with_fee", 1189.0, 1000, [0.1, 0.1], 10)
    assert gives("with_fee", 940.0, 1000, [0.0, 0.0, 0.0], 20)


def test_with_entry():
    """with_entry takes the entry charge off the money put in: 1,000 at 2% through +10% and -50% with no fee, and at 5% through two quarters of +10% with a fee of 10."""
    assert gives("with_entry", 539.0, 1000, [0.1, -0.5], 0.02, 0)
    assert gives("with_entry", 1128.5, 1000, [0.1, 0.1], 0.05, 10)


def test_after_tax():
    """after_tax at 25% with an allowance of 300: 1,500 received on 1,000 paid, 1,200 on 1,000, 1,300 on 1,000 and 800 on 1,000."""
    assert gives("after_tax", 1450.0, 1500, 1000, 0.25, 300)
    assert gives("after_tax", 1200.0, 1200, 1000, 0.25, 300)
    assert gives("after_tax", 1300.0, 1300, 1000, 0.25, 300)
    assert gives("after_tax", 800.0, 800, 1000, 0.25, 300)


def test_in_start_money():
    """in_start_money for 1,100 when the price index went from 200 to 220, 1,000 when it stayed at 150, and 900 when it fell from 100 to 90."""
    assert gives("in_start_money", 1000.0, 1100, 200.0, 220.0)
    assert gives("in_start_money", 1000.0, 1000, 150.0, 150.0)
    assert gives("in_start_money", 1000.0, 900, 100.0, 90.0)


def test_kept():
    """kept gives the five amounts in order, for 8,000 through four quarters with every cost switched on."""
    kind, got = outcome(function("kept"), 8000, other_returns(), other_costs())
    assert kind == "returned"
    assert five_amounts(got, [9779.616, 9681.81984, 9639.32264, 9023.593584, 9498.5195621053])


def test_kept_for_the_sample():
    """kept for the sample: 20,000 through eight quarters, where the gain after costs is only a little above the allowance."""
    kind, got = outcome(function("kept"), 20000, sample_returns(), sample_costs())
    assert kind == "returned"
    assert five_amounts(
        got, [21448.4072821493, 21019.4391365064, 20812.7108539886, 20734.5331404915, 19794.303714073]
    )


def test_yearly_rate():
    """yearly_rate for 1,000 to 1,210 in 8 quarters, 1,000 to 1,100 in 2 quarters, 2,000 to 1,800 in 4 and 500 to 500 in 3."""
    assert gives("yearly_rate", 0.1, 1000, 1210, 8)
    assert gives("yearly_rate", 0.21, 1000, 1100, 2)
    assert gives("yearly_rate", -0.1, 2000, 1800, 4)
    assert gives("yearly_rate", 0.0, 500, 500, 3)


def test_cost_lines():
    """cost_lines gives the nine lines of the sample's report, as a list."""
    got = outcome(function("cost_lines"), 20000, sample_returns(), sample_costs())
    assert got == ("returned", SAMPLE_LINES)


def test_a_saver_who_came_out_ahead():
    """cost_lines for 8,000 through four quarters in which prices fell, with the spec's last line for a saver who ended ahead."""
    got = outcome(function("cost_lines"), 8000, other_returns(), other_costs())
    assert got == ("returned", OTHER_LINES)


def test_leaves_arguments_alone():
    """No function changes the list of returns or the dictionary of costs it's given."""
    returns = sample_returns()
    costs = sample_costs()
    assert outcome(function("with_fee"), 1000, returns, 5)[0] == "returned"
    assert outcome(function("with_entry"), 1000, returns, 0.01, 5)[0] == "returned"
    assert outcome(function("kept"), 1000, returns, costs)[0] == "returned"
    assert outcome(function("cost_lines"), 1000, returns, costs)[0] == "returned"
    assert returns == sample_returns()
    assert costs == sample_costs()


def test_program():
    """Run directly, the file prints the sample's nine lines."""
    assert run() == "\n".join(SAMPLE_LINES) + "\n"
