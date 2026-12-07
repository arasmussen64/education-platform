from checks import run, run_with

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7).


def test_before_and_after():
    """Prints Ada Bob 0, then Bob Ada 1."""
    assert run() == "Ada Bob 0\nBob Ada 1\n"


def test_swaps_using_the_names():
    """Works for any two players and any number of turns, using the names playing, waiting and turns."""
    assert run_with({"playing": "Cy", "waiting": "Di", "turns": 4}) == "Cy Di 4\nDi Cy 5\n"
