"""Module 5's two lab bases, content/lab-bases/ds/ and content/lab-bases/paper/,
read as files (their images are built and tried in Docker by hand and, once a
lab uses them, by the Labs job; their READMEs say what was tried).

What is held here: the paper base's first layer is the plain labs' own, byte
for byte; its checkers are Python 3.12 with Unix line endings; the software
base starts from the network base, fetches its two pins by version and
checks each against the SHA-256 its README records; each service netlab
learns has its unit; and the clock kit (a machine's own clock, chrony@)
lives in the network base alone, used by both bases built on it (the Module
5 plan, section 4.1, PR N2).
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


def test_scenery_comes_only_from_owner_topics_that_wrote_it() -> None:
    # Each scenery program is written into the base by its owner topic's
    # first writer, from the prototype named in the README (the plan, 4.2),
    # into scenery/<owner>/. The shop API is csa.ds.concurrency's, and its
    # unit lives with it, not among the base's own services.
    assert sorted(p.name for p in (DS / "scenery").iterdir()) == [
        "availability",
        "caching",
        "capacity",
        "concurrency",
        "degradation",
        "messaging",
    ]
    assert not (DS / "units" / "shop-api@.service").exists()


AVAILABILITY = DS / "scenery" / "availability"


def test_the_pair_labs_av_check_is_the_paper_bases() -> None:
    # The pair labs write a budget beside a running pair, and a lab never
    # needs both bases, so the software base carries a copy of av-check.
    assert (AVAILABILITY / "av-check").read_bytes() == (PAPER / "av-check").read_bytes()


@pytest.mark.parametrize("name", ["shop-app", "avprobe"])
def test_the_pair_labs_programs_are_python_312(name) -> None:
    data = (AVAILABILITY / name).read_bytes()
    assert data.startswith(b"#!/usr/bin/python3\n")
    ast.parse(data.decode("utf-8"), feature_version=(3, 12))


def test_the_software_base_installs_the_pair_labs_scenery() -> None:
    text = (DS / "Dockerfile").read_text(encoding="utf-8")
    assert (
        "COPY --chmod=755 scenery/availability/shop-app scenery/availability/avprobe "
        "scenery/availability/av-check /usr/local/bin/" in text
    )
    assert "scenery/availability/shop-app@.service /etc/systemd/system/" in text
    assert "scenery/availability/availability.sh /usr/local/lib/dslab/" in text


CONCURRENCY = DS / "scenery" / "concurrency"


def test_the_shop_api_labs_sheet_check_is_the_paper_bases() -> None:
    # The shop API's labs write sheets beside a running API, and a lab never
    # needs both bases, so the software base carries a copy of sheet-check.
    # Every lab that pins its SHA-256 (tool_intact) pins the paper base's.
    assert (CONCURRENCY / "sheet-check").read_bytes() == (
        PAPER / "sheet-check"
    ).read_bytes()


def test_the_shop_api_program_is_python_312() -> None:
    data = (CONCURRENCY / "shop_api.py").read_bytes()
    ast.parse(data.decode("utf-8"), feature_version=(3, 12))


@pytest.mark.parametrize(
    "name",
    [
        "shop-api",
        "loadtest",
        "db-watch",
        "nightly-invoices",
        "shop-fault",
        "shop-watch",
        "shop-orders",
    ],
)
def test_the_shop_api_labs_scripts_start_with_bash(name) -> None:
    assert (CONCURRENCY / name).read_bytes().startswith(b"#!/bin/bash\n"), name


def test_the_software_base_installs_the_shop_api_labs_scenery() -> None:
    text = (DS / "Dockerfile").read_text(encoding="utf-8")
    assert (
        "COPY --chmod=755 scenery/concurrency/shop-api scenery/concurrency/loadtest "
        "scenery/concurrency/db-watch \\\n     scenery/concurrency/nightly-invoices "
        "scenery/concurrency/sheet-check /usr/local/bin/" in text
    )
    assert "scenery/concurrency/shop-api@.service /etc/systemd/system/" in text
    assert "scenery/concurrency/shop_api.py /usr/local/share/dslab/" in text
    assert "scenery/concurrency/concurrency.sh /usr/local/lib/dslab/" in text
    # A machine's /etc/shop is laid over the lab machine's, which must exist.
    assert "install -d -m 755 /etc/shop" in text
    # The access log the labs' checks count: caller method path status ms.
    launcher = (CONCURRENCY / "shop-api").read_text(encoding="utf-8")
    assert '"%(h)s %(m)s %(U)s %(s)s %(M)s"' in launcher


def test_the_shoppers_program_is_python_312() -> None:
    data = (CONCURRENCY / "shoppers").read_bytes()
    assert data.startswith(b"#!/usr/bin/python3\n")
    ast.parse(data.decode("utf-8"), feature_version=(3, 12))


def test_the_software_base_installs_the_chain_labs_scenery() -> None:
    # csa.ds.failure's additions to the shop program: the apps, the faults
    # (one program linked under each machine's name), the watcher, the
    # orders and the checks' helpers.
    text = (DS / "Dockerfile").read_text(encoding="utf-8")
    assert (
        "COPY --chmod=755 scenery/concurrency/shoppers scenery/concurrency/shop-fault "
        "scenery/concurrency/shop-watch \\\n     scenery/concurrency/shop-orders "
        "/usr/local/bin/" in text
    )
    assert "scenery/concurrency/shoppers@.service /etc/systemd/system/" in text
    assert "scenery/concurrency/failure.sh /usr/local/lib/dslab/" in text
    assert 'ln -s shop-fault "/usr/local/bin/$m-$k"' in text


CACHING = DS / "scenery" / "caching"


def test_the_catalog_is_python_312() -> None:
    data = (CACHING / "catalog").read_bytes()
    assert data.startswith(b"#!/usr/bin/python3\n")
    ast.parse(data.decode("utf-8"), feature_version=(3, 12))


@pytest.mark.parametrize("name", ["app-load", "shop-admin"])
def test_the_caching_tools_are_bash(name) -> None:
    assert (CACHING / name).read_bytes().startswith(b"#!/bin/bash\n")


def test_the_software_base_installs_the_caching_scenery() -> None:
    text = (DS / "Dockerfile").read_text(encoding="utf-8")
    assert (
        "COPY --chmod=755 scenery/caching/catalog scenery/caching/app-load "
        "scenery/caching/shop-admin /usr/local/bin/" in text
    )
    assert "scenery/caching/catalog@.service /etc/systemd/system/" in text
    assert "scenery/caching/caching.sh /usr/local/lib/dslab/" in text
    assert "scenery/caching/catalog.sql /usr/local/share/shop/" in text
    assert "/usr/local/share/shop/browse.uris" in text


def test_the_apps_list_of_paths_is_the_designers() -> None:
    # The awk line in the Dockerfile makes the app's 10,000 paths; the
    # caching designer's file (2026-12-13) was the same bytes. Here the same
    # arithmetic in Python: 8 in 10 requests to 200 popular products, 2,120
    # products in all.
    text = (DS / "Dockerfile").read_text(encoding="utf-8")
    assert "(i % 10 < 8) ? (i * 7) % 200 + 1 : (i * 7919) % 10000 + 1" in text
    ids = [
        (i * 7) % 200 + 1 if i % 10 < 8 else (i * 7919) % 10000 + 1
        for i in range(10000)
    ]
    assert len(set(ids)) == 2120
    popular = sum(1 for i in ids if i <= 200)
    assert 8000 <= popular < 8200


def test_the_catalogs_unit_reads_the_machines_own_settings() -> None:
    unit = (CACHING / "catalog@.service").read_text(encoding="utf-8")
    assert "lab-enter %i /usr/local/bin/catalog" in unit
    assert "LogRateLimitIntervalSec=0" in unit
    catalog = (CACHING / "catalog").read_text(encoding="utf-8")
    assert '"/etc/shop/catalog.conf"' in catalog


DEGRADATION = DS / "scenery" / "degradation"


@pytest.mark.parametrize("name", ["dep-svc", "shop-web"])
def test_the_shops_programs_are_python_312(name) -> None:
    data = (DEGRADATION / name).read_bytes()
    assert data.startswith(b"#!/usr/bin/python3\n")
    ast.parse(data.decode("utf-8"), feature_version=(3, 12))


def test_the_software_base_installs_the_degradation_scenery() -> None:
    text = (DS / "Dockerfile").read_text(encoding="utf-8")
    assert (
        "COPY --chmod=755 scenery/degradation/dep-svc scenery/degradation/shop-web "
        "/usr/local/bin/" in text
    )
    assert (
        "scenery/degradation/dep@.service scenery/degradation/shop-web@.service "
        "/etc/systemd/system/" in text
    )
    assert "scenery/degradation/degradation.sh /usr/local/lib/dslab/" in text
    assert (
        "scenery/degradation/recs.html scenery/degradation/empty.html "
        "/var/www/fallback/" in text
    )
    # Layer 4 keeps its owners in the order they were written: degradation's
    # lines come after messaging's.
    assert text.index("scenery/messaging/") < text.index("scenery/degradation/")


def test_the_shop_asks_its_flags_and_parts_by_their_test_names() -> None:
    # The module's names end in .test (the plan, 3.2), and the shop's code
    # defaults are what every prompt states: recommendations on, ordering
    # open.
    web = (DEGRADATION / "shop-web").read_text(encoding="utf-8")
    assert "http://flags.shop.test:8016/ofrep/v1/evaluate/flags/" in web
    assert 'DEFAULTS = {"recs-block": True, "ordering": "open"}' in web
    assert ".internal" not in web
    unit = (DEGRADATION / "dep@.service").read_text(encoding="utf-8")
    assert "lab-enter svc /usr/local/bin/dep-svc %i" in unit
    helpers = (DEGRADATION / "degradation.sh").read_text(encoding="utf-8")
    assert "svc.shop.test" in helpers and "http://shop.test/product/" in helpers


# --- The clock kit, in the network base (the Module 5 plan, 4.1, PR N2) ----------

NET = BASES / "net"
KIT_SCRIPTS = ("machine-clock", "chronyd-machine", "clock-follow")
KIT_UNITS = ("chrony@.service", "clock-follow@.service", "machine-clocks.service")
KIT_C = ("faketime-noshm.c", "daemon-timestamps.c")


def test_the_clock_kit_has_one_home_the_network_base() -> None:
    for name in KIT_SCRIPTS:
        assert (NET / name).read_bytes().startswith(b"#!/bin/bash\n"), name
    for name in KIT_UNITS:
        assert (NET / "units" / name).is_file(), name
    for name in KIT_C:
        assert (NET / "c" / name).is_file(), name
    # No base built on it keeps a copy of any part, so one chrony@ serves both.
    names = {*KIT_SCRIPTS, *KIT_UNITS, *KIT_C}
    for base in ("id", "ds"):
        copies = [
            p.relative_to(BASES).as_posix()
            for p in (BASES / base).rglob("*")
            if p.name in names
        ]
        assert not copies, copies


def test_the_network_base_installs_builds_and_enables_the_kit() -> None:
    text = (NET / "Dockerfile").read_text(encoding="utf-8")
    assert (
        len(re.findall(r"^FROM ", text, re.M)) == 2
        and "FROM ubuntu:24.04 AS shims" in text
    )
    for name in ("faketime-noshm", "daemon-timestamps"):
        assert f"-o /src/{name}.so /src/{name}.c" in text
    assert re.search(r"--no-install-recommends frr .* chrony faketime \\\n", text)
    assert re.search(r"systemctl disable .* chrony \\\n", text)
    assert (
        "COPY --from=shims /src/faketime-noshm.so /src/daemon-timestamps.so "
        "/usr/local/lib/netlab/" in text
    )
    assert (
        "COPY machine-clock chronyd-machine clock-follow /usr/local/lib/netlab/" in text
    )
    assert "touch /etc/radvd.conf /etc/faketimerc" in text
    assert "systemctl enable netlab.service machine-clocks.service" in text
    # The plain chrony units, which would set the real clock, are replaced.
    assert " chrony chronyd; do" in (NET / "plain-units").read_text(encoding="utf-8")


@pytest.mark.parametrize("base", ["id", "ds"])
def test_a_base_on_the_network_base_uses_its_kit(base) -> None:
    text = (BASES / base / "Dockerfile").read_text(encoding="utf-8")
    assert len(re.findall(r"^FROM ", text, re.M)) == 1, "no compiling stage of its own"
    for word in ("chrony", "faketime", "machine-clocks", "/etc/clock", "gcc"):
        assert not re.search(rf"^(RUN|COPY| &&|      ).*{word}", text, re.MULTILINE), (
            word
        )
    assert (
        "chrony"
        not in (BASES / base / "lib" / "plain-units")
        .read_text(encoding="utf-8")
        .split("set -euo pipefail", 1)[1]
    )


def test_one_chrony_unit_runs_the_identity_bases_time_server_command() -> None:
    # On a machine without a clock of its own, chrony@ starts exactly what
    # the identity base's own unit started: "chronyd -x -d -f FILE" through
    # lab-enter; clock-follow@ is skipped by its condition.
    unit = (NET / "units" / "chrony@.service").read_text(encoding="utf-8")
    assert (
        "ExecStart=/usr/sbin/ip netns exec %i /usr/local/lib/netlab/lab-enter %i "
        "/usr/local/lib/netlab/chronyd-machine\n" in unit
    )
    assert "Wants=clock-follow@%i.service" in unit
    wrapper = (NET / "chronyd-machine").read_text(encoding="utf-8")
    # chronyd under its second name, so a host's AppArmor profile for
    # /usr/sbin/chronyd never confines it (chronyd-machine says why).
    assert wrapper.rstrip().endswith(
        "exec /usr/local/lib/netlab/chronyd -x -d -f /etc/chrony/chrony.conf"
    )
    assert wrapper.count("exec ") == 1
    docker = (NET / "Dockerfile").read_text(encoding="utf-8")
    assert "ln /usr/sbin/chronyd /usr/local/lib/netlab/chronyd" in docker
    follow = (NET / "units" / "clock-follow@.service").read_text(encoding="utf-8")
    assert "ConditionPathExists=/etc/netns/%i/faketimerc" in follow
    assert "BindsTo=chrony@%i.service" in follow


def test_the_kits_paths_are_the_network_bases() -> None:
    boot = (NET / "units" / "machine-clocks.service").read_text(encoding="utf-8")
    assert "ExecStart=/usr/local/lib/netlab/machine-clock boot\n" in boot
    enter = (NET / "lab-enter").read_text(encoding="utf-8")
    assert "/usr/local/lib/netlab/faketime-noshm.so " in enter
    assert "idlab" not in enter
    # No program a host's AppArmor profile confines (hostname, domainname)
    # runs between the preload and the command: the shell names the machine.
    last = enter.rstrip().splitlines()[-1]
    assert "> /proc/sys/kernel/hostname" in last
    assert 'hostname "' not in last and 'domainname "' not in last
    idlib = (BASES / "id" / "lib" / "idlib.sh").read_text(encoding="utf-8")
    assert "/usr/local/lib/netlab/machine-clock offset" in idlib
    for path in (NET / "c" / name for name in KIT_C):
        assert b"\r" not in path.read_bytes()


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
    for script in scripts:
        assert script.read_bytes().startswith(b"#!/bin/bash\n"), script.name
