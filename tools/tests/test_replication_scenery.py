"""csa.ds.replication's scenery: one folder, copied into each of the topic's
seven labs (the order desk and its unit, the two-leaders lab's lab-rule,
the build-time repl-build, the checks' replication.sh and install). Each
lab's Dockerfile copies it first, so Docker builds that layer once; this
holds the seven copies byte for byte equal, as test_consistency_scenery.py
does for consistency's. It stays in the labs rather than lab-base-ds while
other writers change the base in parallel (the plan's wave 3); the desk
is the base's to take when consensus or messaging needs it.
"""

from paper_checkers import ROOT

LABS = ROOT / "content" / "topics" / "csa.ds.replication" / "exercises"
ALL = sorted(path.name for path in LABS.iterdir() if path.is_dir())


def files_of(lab: str) -> dict[str, bytes]:
    folder = LABS / lab / "scenery"
    return {path.name: path.read_bytes() for path in sorted(folder.iterdir())}


def test_the_topic_has_its_seven_labs() -> None:
    assert ALL == [
        "build-three-copies",
        "debug-the-drill-lost-orders",
        "example-lag-and-loss",
        "example-two-leaders",
        "fill-make-it-wait",
        "review-orders-have-stopped",
        "write-promote-and-count",
    ]


def test_every_lab_has_the_same_scenery() -> None:
    first = files_of(ALL[0])
    assert set(first) == {
        "install",
        "lab-rule",
        "orders",
        "orders@.service",
        "repl-build",
        "replication.sh",
    }
    for lab in ALL[1:]:
        assert files_of(lab) == first, f"{lab}/scenery differs from {ALL[0]}/scenery"


def test_the_scenery_has_unix_line_endings() -> None:
    for name, data in files_of(ALL[0]).items():
        assert b"\r" not in data, f"{name} has Windows line endings"


def test_each_lab_copies_the_scenery_first() -> None:
    for lab in ALL:
        lines = (LABS / lab / "Dockerfile").read_text(encoding="utf-8").splitlines()
        steps = [line for line in lines if line and not line.startswith("#")]
        assert steps[:3] == [
            "FROM lab-base-ds",
            "COPY scenery/ /usr/local/share/replication/",
            "RUN bash /usr/local/share/replication/install",
        ], lab


def test_every_wrong_fix_names_a_check_of_its_lab() -> None:
    for lab in ALL:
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
