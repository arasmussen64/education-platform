from checks import run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7).


def test_oslo():
    """Typing Oslo, 4 and 11 prints Oslo warmed up by 7 degrees."""
    assert run("Oslo\n4\n11\n") == "Oslo warmed up by 7 degrees.\n"


def test_other_values():
    """Works for another city and other temperatures: Lima, 18 and 21 gives 3."""
    assert run("Lima\n18\n21\n") == "Lima warmed up by 3 degrees.\n"


def test_below_zero():
    """Works for a morning of -6 and an afternoon of 2: Nuuk gives 8."""
    assert run("Nuuk\n-6\n2\n") == "Nuuk warmed up by 8 degrees.\n"
