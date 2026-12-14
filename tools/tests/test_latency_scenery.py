"""csa.ds.latency's scenery: one folder, copied into each of the topic's four
network labs (the shop's product API, the product page, the seed, the
checks' helpers and budget-check). Each lab's Dockerfile copies it first, so
Docker builds that layer once; this holds the four copies byte for byte
equal, as the Module 5 bases did while one file lived in two places. It
moves into lab-base-ds's scenery/ once Module 5's first wave has landed and
no other writer is building the base at the same time (the hand-back of
the topic's pull request says why it waited).
"""

import ast

from paper_checkers import ROOT

LABS = ROOT / "content" / "topics" / "csa.ds.latency" / "exercises"
NETWORK_LABS = [
    "example-measure-the-shop",
    "fill-budget-sheet",
    "build-shop-goes-east",
    "debug-slow-product-pages",
]
PYTHON = ["product-api", "shop-page", "budget-check"]


def files_of(lab: str) -> dict[str, bytes]:
    folder = LABS / lab / "scenery"
    return {path.name: path.read_bytes() for path in sorted(folder.iterdir())}


def test_every_network_lab_has_the_same_scenery() -> None:
    first = files_of(NETWORK_LABS[0])
    assert {"product-api", "budget-check", "latency.sh", "install"} <= set(first)
    for lab in NETWORK_LABS[1:]:
        assert files_of(lab) == first, (
            f"{lab}/scenery differs from {NETWORK_LABS[0]}/scenery"
        )


def test_the_scenery_is_unix_text_and_python_3_12() -> None:
    for name, data in files_of(NETWORK_LABS[0]).items():
        assert b"\r" not in data, f"{name} has Windows line endings"
        if name in PYTHON:
            assert data.startswith(b"#!/usr/bin/python3\n"), name
            ast.parse(data.decode(), feature_version=(3, 12))


def test_each_lab_copies_the_scenery_first() -> None:
    for lab in NETWORK_LABS:
        lines = (LABS / lab / "Dockerfile").read_text(encoding="utf-8").splitlines()
        steps = [line for line in lines if line and not line.startswith("#")]
        assert steps[:3] == [
            "FROM lab-base-ds",
            "COPY scenery/ /usr/local/share/latency/",
            "RUN bash /usr/local/share/latency/install",
        ], lab
