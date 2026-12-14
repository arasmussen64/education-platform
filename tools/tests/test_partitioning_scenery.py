"""csa.ds.partitioning's scenery: one folder, copied into each of the topic's
three basket-store labs (the basket service, its library, the seed, the
checks' tool and helpers). Each lab's Dockerfile copies it first, so Docker
builds that layer once; this holds the three copies byte for byte equal, as
test_latency_scenery.py does for latency's. It stays in the labs, not in
lab-base-ds, because only this topic uses it (lab-base-ds's README,
"Scenery").
"""

import ast

from paper_checkers import ROOT

LABS = ROOT / "content" / "topics" / "csa.ds.partitioning" / "exercises"
BASKET_LABS = [
    "example-three-nodes-and-a-fourth",
    "build-baskets-on-four-nodes",
    "debug-one-node-is-full",
]
PYTHON = ["shop-baskets", "baskets-check", "basketlib.py"]


def files_of(lab: str) -> dict[str, bytes]:
    folder = LABS / lab / "scenery"
    return {path.name: path.read_bytes() for path in sorted(folder.iterdir())}


def test_every_basket_lab_has_the_same_scenery() -> None:
    first = files_of(BASKET_LABS[0])
    assert {"shop-baskets", "baskets-check", "basketlib.py", "install"} <= set(first)
    for lab in BASKET_LABS[1:]:
        assert files_of(lab) == first, (
            f"{lab}/scenery differs from {BASKET_LABS[0]}/scenery"
        )


def test_the_scenery_is_unix_text_and_python_3_12() -> None:
    for name, data in files_of(BASKET_LABS[0]).items():
        assert b"\r" not in data, f"{name} has Windows line endings"
        if name in PYTHON:
            if not name.endswith(".py"):
                assert data.startswith(b"#!/usr/bin/python3\n"), name
            ast.parse(data.decode(), feature_version=(3, 12))


def test_each_lab_copies_the_scenery_first() -> None:
    for lab in BASKET_LABS:
        lines = (LABS / lab / "Dockerfile").read_text(encoding="utf-8").splitlines()
        steps = [line for line in lines if line and not line.startswith("#")]
        assert steps[:3] == [
            "FROM lab-base-ds",
            "COPY scenery/ /usr/local/share/partitioning/",
            "RUN bash /usr/local/share/partitioning/install",
        ], lab


def test_the_slot_rule_is_valkeys() -> None:
    """The checks work each key's slot out themselves: the rule must be
    Valkey's (CRC16 of the key or its hash tag, mod 16384), as captured from
    `cluster keyslot` in the worked example on 2026-12-14."""
    source = (LABS / BASKET_LABS[0] / "scenery" / "basketlib.py").read_text(
        encoding="utf-8"
    )
    space: dict[str, object] = {}
    exec(compile(source, "basketlib.py", "exec"), space)  # noqa: S102
    keyslot = space["keyslot"]
    assert callable(keyslot)
    seen = {
        "basket:{17}": 12304,
        "items:{17}": 12304,
        "{17}": 12304,
        "basket:17": 13323,
        "items:17": 7796,
        "stats:visits": 1473,
        "basket:{1}:2": 9842,
    }
    for key, slot in seen.items():
        assert keyslot(key) == slot, key
