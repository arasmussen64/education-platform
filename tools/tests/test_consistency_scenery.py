"""csa.ds.consistency's scenery: one folder, copied into each of the topic's
four two-city labs (the business's command, the checks' cons-check, the
build-time pair-build and install). Each lab's Dockerfile copies it first,
so Docker builds that layer once; this holds the four copies byte for byte
equal, as test_latency_scenery.py does for latency's. It stays in the labs
rather than lab-base-ds while other writers build the base in parallel (the
plan's wave 2); a later tidy-up may move it, with csa.ds.replication's,
which uses the same pair.
"""

from paper_checkers import ROOT

LABS = ROOT / "content" / "topics" / "csa.ds.consistency" / "exercises"
TWO_CITY_LABS = [
    "example-two-cities",
    "fill-depot-services",
    "build-three-promises",
    "debug-sydney-out-of-step",
]
STORY = {
    "example-two-cities": "shop",
    "fill-depot-services": "shop",
    "build-three-promises": "tickets",
    "debug-sydney-out-of-step": "shop",
}


def files_of(lab: str) -> dict[str, bytes]:
    folder = LABS / lab / "scenery"
    return {path.name: path.read_bytes() for path in sorted(folder.iterdir())}


def test_every_two_city_lab_has_the_same_scenery() -> None:
    first = files_of(TWO_CITY_LABS[0])
    assert set(first) == {"pairapp", "cons-check", "pair-build", "install"}
    for lab in TWO_CITY_LABS[1:]:
        assert files_of(lab) == first, (
            f"{lab}/scenery differs from {TWO_CITY_LABS[0]}/scenery"
        )


def test_the_scenery_is_unix_bash() -> None:
    for name, data in files_of(TWO_CITY_LABS[0]).items():
        assert b"\r" not in data, f"{name} has Windows line endings"
        assert data.startswith(b"#!/bin/bash\n"), name


def test_each_lab_copies_the_scenery_first() -> None:
    for lab in TWO_CITY_LABS:
        lines = (LABS / lab / "Dockerfile").read_text(encoding="utf-8").splitlines()
        steps = [line for line in lines if line and not line.startswith("#")]
        assert steps[:3] == [
            "FROM lab-base-ds",
            "COPY scenery/ /usr/local/share/consistency/",
            f"RUN bash /usr/local/share/consistency/install {STORY[lab]}",
        ], lab


def test_every_wrong_fix_names_a_check_of_its_lab() -> None:
    for lab in [*TWO_CITY_LABS, "write-review-seatly"]:
        ids = {
            line.split(":", 1)[1].strip()
            for line in (LABS / lab / "checks.yaml")
            .read_text(encoding="utf-8")
            .splitlines()
            if line.startswith("  - id:")
        }
        for wrong in sorted((LABS / lab / "wrong").glob("*.sh")):
            first = wrong.read_text(encoding="utf-8").splitlines()[0]
            assert first.startswith("# fails: "), wrong.name
            assert set(first.removeprefix("# fails: ").split()) <= ids, wrong.name
