"""Module 5's two lab bases, content/lab-bases/ds/ and content/lab-bases/paper/,
read as files (their images are built and tried in Docker by hand and, once a
lab uses them, by the Labs job; their READMEs say what was tried).

What is held here: the paper base's first layer is the plain labs' own, byte
for byte; its checkers are Python 3.12 with Unix line endings; the software
base starts from the network base, fetches its two pins by version and
checks each against the SHA-256 its README records; each service netlab
learns has its unit; and the clock kit's copies match the identity base's
until the network base holds the one kit (the Module 5 plan, section 4.1).
"""

import ast
import re

import pytest
from paper_checkers import CHECKERS, PAPER, ROOT

BASES = ROOT / "content" / "lab-bases"
DS = BASES / "ds"


def first_run(dockerfile) -> str:
    """The first RUN instruction, with its continuation lines, as written."""
    text = dockerfile.read_text(encoding="utf-8")
    found = re.search(r"^RUN .*?(?<!\\)\n", text, re.MULTILINE | re.DOTALL)
    assert found, dockerfile
    return found.group(0)


def test_the_paper_bases_first_layer_is_the_plain_labs_own() -> None:
    # Docker builds that layer once for every plain lab of Module 3 on.
    assert first_run(PAPER / "Dockerfile") == first_run(BASES / "tm" / "Dockerfile")


def test_the_paper_base_takes_the_learners_sudo_away() -> None:
    text = (PAPER / "Dockerfile").read_text(encoding="utf-8")
    after = text.split(first_run(PAPER / "Dockerfile"), 1)[1]
    assert "rm -f /etc/sudoers.d/learner" in after
    assert (
        "COPY --chmod=755 sheet-check design-check av-check clock-check /usr/local/bin/"
        in after
    )
    assert after.rstrip().endswith('CMD ["sleep", "infinity"]')
    assert "\nUSER learner\n" in after


@pytest.mark.parametrize("name", CHECKERS)
def test_a_checker_is_python_312_with_unix_line_endings(name) -> None:
    # The lab's Python is Ubuntu 24.04's 3.12, older than the one these tests
    # run on; "ruff format" at the repository's own target once wrote
    # "except A, B:", which 3.12 refuses. Format these with --target-version
    # py312 (test_policy_checklib.py has the story).
    data = (PAPER / name).read_bytes()
    assert b"\r" not in data
    assert data.startswith(b"#!/usr/bin/python3\n")
    ast.parse(data.decode("utf-8"), feature_version=(3, 12))


def test_the_software_base_starts_from_the_network_base() -> None:
    import labcheck

    assert (
        labcheck.base_named_in((DS / "Dockerfile").read_text(encoding="utf-8")) == "net"
    )


PINS = {
    "nats": (
        "https://github.com/nats-io/natscli/releases/download/v0.5.2/nats-0.5.2-linux-amd64.zip",
        "9dddf92072bba154c11a08165718fb6ee42af1f25ce4f1bb284d2fc141abcff2",
    ),
    "flagd": (
        "https://github.com/open-feature/flagd/releases/download/flagd/v0.19.0/flagd_0.19.0_Linux_x86_64.tar.gz",
        "63a8a6c7adcb026b76e11f76fdd5c2b9bae74a4df30cbee81c82dac02061df8c",
    ),
}


@pytest.mark.parametrize("program", sorted(PINS))
def test_each_pin_is_fetched_by_version_and_checked(program) -> None:
    url, sha = PINS[program]
    dockerfile = (DS / "Dockerfile").read_text(encoding="utf-8")
    readme = (DS / "README.md").read_text(encoding="utf-8")
    assert url in dockerfile and url in readme
    assert f"echo '{sha}  " in dockerfile and "| sha256sum -c -" in dockerfile
    assert sha in readme


def test_every_service_netlab_learns_has_its_unit() -> None:
    registry = (DS / "services.d" / "ds.sh").read_text(encoding="utf-8")
    services = re.findall(r"^ETC_OF\[([a-z-]+)\]=", registry, re.MULTILINE)
    assert services == ["postgres", "pgbouncer", "valkey", "etcd", "nats", "flagd"]
    for service in services:
        assert (DS / "units" / f"{service}@.service").is_file(), service
        assert re.search(rf"^STATE_OF\[{service}\]=", registry, re.MULTILINE), service


def test_no_scenery_is_in_the_base_yet() -> None:
    # Each scenery program is written into the base by its owner topic's
    # first writer, from the prototype named in the README (the plan, 4.2).
    assert not (DS / "scenery").exists()
    assert not (DS / "units" / "shop-api@.service").exists()


@pytest.mark.parametrize(
    ("ours", "theirs", "paths"),
    [
        ("c/faketime-noshm.c", "lib/faketime-noshm.c", None),
        ("lib/machine-clock", "lib/machine-clock", None),
        (
            "units/machine-clocks.service",
            "units/machine-clocks.service",
            ("dslab", "idlab"),
        ),
    ],
)
def test_the_clock_kit_is_the_identity_bases_until_the_network_base_holds_it(
    ours, theirs, paths
) -> None:
    # Two copies of one kit until the clock kit moves into the network base
    # (the Module 5 plan, section 4.1, PR N2); then both bases drop theirs
    # and this test goes with them.
    mine = (DS / ours).read_bytes()
    identity = (BASES / "id" / theirs).read_bytes()
    if paths:
        mine = mine.replace(paths[0].encode(), paths[1].encode())
    assert mine == identity


def test_no_file_in_either_base_has_windows_line_endings() -> None:
    crlf = [
        path.relative_to(BASES).as_posix()
        for base in (DS, PAPER)
        for path in sorted(base.rglob("*"))
        if path.is_file() and b"\r\n" in path.read_bytes()
    ]
    assert not crlf, f"Windows line endings in: {', '.join(crlf)}"


def test_every_script_in_the_software_base_starts_with_its_interpreter() -> None:
    scripts = [
        DS / "bin" / "ds-pg",
        *(DS / "lib" / n for n in ("firstboot", "pg-seed", "plain-units")),
    ]
    scripts += [
        DS / "lib" / n for n in ("machine-clock", "chronyd-machine", "clock-follow")
    ]
    for script in scripts:
        assert script.read_bytes().startswith(b"#!/bin/bash\n"), script.name
