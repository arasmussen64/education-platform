"""The copies csa.ds.time's labs carry, held equal to their originals.

The time topic's worked example runs on lab-base-ds, which has no
clock-check (the paper base's checker of event diagrams), so it carries a
copy; its checks then judge the learner's diagram exactly as the paper labs
do. The shop's two price databases (shop-price, shop-db-wire and the
PostgreSQL settings) are scenery shared by two of the topic's labs, the
worked example and the debug, each with a copy: a lab's folder is all its
Dockerfile can see.
"""

import pytest
from paper_checkers import PAPER, ROOT

LABS = ROOT / "content" / "topics" / "csa.ds.time" / "exercises"
EXAMPLE = LABS / "example-two-clocks" / "scenery"
DEBUG = LABS / "debug-the-price-that-went-back" / "scenery"


def test_the_worked_examples_clock_check_is_the_paper_bases() -> None:
    assert (EXAMPLE / "clock-check").read_bytes() == (
        PAPER / "clock-check"
    ).read_bytes()


@pytest.mark.parametrize(
    "name", ["shop-price", "shop-db-wire", "shop-db-wire.service", "time.conf"]
)
def test_the_two_labs_share_one_shop(name) -> None:
    assert (EXAMPLE / name).read_bytes() == (DEBUG / name).read_bytes()
