from checks import run

# Hidden tests: the learner sees each docstring and whether it passed, but
# not the failure messages (v1 spec, F7).


def test_seventeen():
    """Typing 17 prints 12, 7, 2, then Left: 2"""
    assert run("17\n") == "12\n7\n2\nLeft: 2\n"


def test_three():
    """Typing 3 prints only Left: 3"""
    assert run("3\n") == "Left: 3\n"


def test_ten():
    """Typing 10 prints 5, 0, then Left: 0"""
    assert run("10\n") == "5\n0\nLeft: 0\n"


def test_twenty_three():
    """Typing 23 prints 18, 13, 8, 3, then Left: 3"""
    assert run("23\n") == "18\n13\n8\n3\nLeft: 3\n"
