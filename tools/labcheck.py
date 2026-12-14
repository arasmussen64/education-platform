"""The lab checker's local mode (ADR-0018): labs in containers on this machine.

A lab is an exercise with `runtime: lab` in content/. Its folder holds a
Dockerfile (the scenario), checks.yaml (what must be true when the lab is
done), solution.sh (the reference fix) and wrong/*.sh (fixes that must fail).

Run from the repository root:

    python -m uv run python tools/labcheck.py list
    python -m uv run python tools/labcheck.py start csa.linux.shell build-log-report
    python -m uv run python tools/labcheck.py shell csa.linux.shell build-log-report
    python -m uv run python tools/labcheck.py check csa.linux.shell build-log-report
    python -m uv run python tools/labcheck.py stop  csa.linux.shell build-log-report
    python -m uv run python tools/labcheck.py status
    python -m uv run python tools/labcheck.py stop  --all
    python -m uv run python tools/labcheck.py test  csa.linux.shell build-log-report
    python -m uv run python tools/labcheck.py test  --all --jobs 4
    python -m uv run python tools/labcheck.py test  --all --jobs 4 --shard 0/8

`start` builds the lab's image and starts its container. Run again, it keeps
the work: a running lab is left alone, and a stopped one (after a restart of
Docker or the computer) is started again as it was. `start --fresh` is the
only way to throw the work away and begin again. `shell` opens a shell in the
lab as the learner; `check` runs the checks and prints the result to paste
into the lab's box on the site; `stop` removes the container and the work in
it. `status` lists every lab container this tool started, and `stop --all`
removes the ones `start` made.

`test` is for authors and CI: the pristine container must not pass, the
reference solution must pass, every known-wrong fix must fail at least one
check. A known-wrong fix whose first line names checks, `# fails: CHECK-ID`,
is held to more and costs less (ADR-0018, fifth amendment): only the named
checks run after it, and each must refuse it by its own answer, not by
running out of time; and once the solution passes, each named check must
pass when it runs first and alone on a fresh solved lab. A lab whose
exercise.yaml says `lab: { restart_trial: true }` also
gets the restart trial: once its solution passes, the container is
restarted (`docker restart`, then the wait for its boot) and every check
must pass again, so a fix that a reboot loses is caught. `--jobs` tests
several labs at once; `--shard I/N` takes one machine's share of the labs,
balanced by how long each lab's contract takes, which is how CI splits the
run across machines.

A lab whose exercise.yaml says `lab: { init: systemd }` boots systemd as PID 1
in a privileged container, and the checker waits for the boot to finish before
asking it anything. If the image has /usr/local/lib/lab/teardown.sh, the
checker runs it before removing the container, so a lab can let go of what it
attached to Docker's machine (the loop devices behind its disks).

A lab's Dockerfile may start `FROM lab-base-<name>` instead of
`FROM ubuntu:24.04`: the network labs share one base this way. The checker
builds content/lab-bases/<name>/ first, tagged lab-base-<name>, whenever it
builds such a lab; when nothing in the base has changed, Docker's cache makes
that a second or two. A base may start from another base the same way (the
identity base starts FROM lab-base-net), and that one is built before it.

Each check gets 30 seconds, or what its `timeout:` in checks.yaml says (up
to 300). A check that runs out of time is stopped inside the container,
with what it started (ADR-0018 says what can escape), and fails saying so.

The checker only asks the container questions. It never changes it, except
when `test` applies a solution to a fresh container of its own.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from datetime import UTC, datetime
from pathlib import Path

import yaml
from content_model import CHECK_SECONDS, Exercise, Expect, LabCheck, LabChecks

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "content" / "topics"

# Goes into every result, so a future change in what a check means can be told
# apart from an old pass.
CHECKER_VERSION = "1"

# A check's command gets this long unless its checks.yaml gives it a
# `timeout:` of its own (content_model.py says why 30); a docker command
# this tool runs gets it too, unless it says otherwise.
CHECK_TIMEOUT_SECONDS = CHECK_SECONDS
# When a check runs out of time, the command is stopped inside the lab as
# well as here. Killing `docker exec` leaves the command it started running
# in the container (tried 2026-11-11: the command and what it had started
# carried on), so a check that boots a VM would leave the VM running, slowing
# every check after it and failing the one that says the VM is gone.
# coreutils' `timeout`, which every lab image has, sends TERM at the limit to
# the command and to everything it started that stayed in its process group,
# then KILL to all of them this much later if the command itself is still
# running. If the command ends on TERM, `timeout` ends too and sends no KILL,
# so a child that ignores TERM is left running (tried 2026-11-11).
STOP_GRACE_SECONDS = 5
# And this tool waits this much longer again for Docker itself, in case
# Docker is what has stuck.
DOCKER_GRACE_SECONDS = 15
# What `timeout` exits with when it stopped the command: 124 when TERM was
# enough, 128 + 9 when it took KILL.
STOPPED_BY_TIMEOUT = {124, 137}
# A systemd lab's first layer installs a lot; on a busy CI runner, with
# several builds at once, a quarter of an hour wasn't always enough.
BUILD_TIMEOUT_SECONDS = 1800
APPLY_TIMEOUT_SECONDS = 300
# systemd boots in a second or two. The limit is long enough for a cloud-init
# first boot that runs apt against a broken user data, on a CI runner where
# every lab's containers boot at once now that the shared layers are warmed
# first. A healthy lab still boots in seconds.
BOOT_TIMEOUT_SECONDS = 480
# `docker restart` gives the container 10 seconds to stop before it kills
# it, then starts it again; the restart trial's boot is waited for after.
RESTART_TIMEOUT_SECONDS = 120

# The learner's account inside every lab image.
LEARNER = "learner"
HOME = f"/home/{LEARNER}"

# Every container this tool starts carries these two labels, so `status` and
# `stop --all` can find them all and can't touch anything else on the machine.
# The first names the lab ("topic/exercise"); the second says who started it:
# "learner" for `start`, "test" for a contract run's throwaway container.
LABEL_LAB = "labcheck.lab"
LABEL_ROLE = "labcheck.role"

# How every command is run, for the lines this tool tells the learner to type.
RUN = "python -m uv run python tools/labcheck.py"


class LabError(Exception):
    """Something the author or the machine has to fix; the message says what."""


@dataclass(frozen=True)
class Lab:
    topic_id: str
    exercise: Exercise
    folder: Path
    checks: list[LabCheck]

    @property
    def name(self) -> str:
        return f"{self.topic_id}/{self.exercise.id}"

    @property
    def image(self) -> str:
        return f"lab-{self.topic_id}-{self.exercise.id}:r{self.exercise.rev}"

    @property
    def container(self) -> str:
        return f"lab-{self.topic_id}-{self.exercise.id}"

    @property
    def init(self) -> str:
        return self.exercise.lab.init if self.exercise.lab else "none"

    @property
    def restart_trial(self) -> bool:
        return bool(self.exercise.lab and self.exercise.lab.restart_trial)


# --- Finding labs -------------------------------------------------------------------


def load_lab(topic_id: str, exercise_id: str, content: Path = CONTENT) -> Lab:
    folder = content / topic_id / "exercises" / exercise_id
    yaml_file = folder / "exercise.yaml"
    if not yaml_file.exists():
        raise LabError(f"no exercise at {folder.as_posix()}")
    exercise = Exercise.model_validate(
        yaml.safe_load(yaml_file.read_text(encoding="utf-8"))
    )
    if exercise.runtime != "lab":
        raise LabError(f"{topic_id}/{exercise_id} is a Python exercise, not a lab")
    checks_file = folder / "checks.yaml"
    if not checks_file.exists():
        raise LabError(f"{topic_id}/{exercise_id} has no checks.yaml")
    checks = LabChecks.model_validate(
        yaml.safe_load(checks_file.read_text(encoding="utf-8"))
    ).checks
    return Lab(topic_id, exercise, folder, checks)


def find_labs(content: Path = CONTENT) -> list[tuple[str, str]]:
    """Every (topic, exercise) whose exercise.yaml says runtime: lab."""
    found: list[tuple[str, str]] = []
    for yaml_file in sorted(content.glob("*/exercises/*/exercise.yaml")):
        data = yaml.safe_load(yaml_file.read_text(encoding="utf-8")) or {}
        if data.get("runtime") == "lab":
            found.append((yaml_file.parents[2].name, yaml_file.parent.name))
    # SPIKE ONLY, never merged: on GitHub's runners, run only the labs named.
    if os.environ.get("GITHUB_ACTIONS"):
        found = [lab for lab in found if f"{lab[0]}/{lab[1]}" in SPIKE_LABS or lab[0] in SPIKE_LABS]
    return found


SPIKE_LABS: set[str] = {"none"}

SPIKE_PROBE = r'''#!/bin/bash
# Spike probe: which AppArmor profiles a runner enforces on the lab bases' programs.
set +e
echo "== kernel $(uname -r)"
[ -r /sys/kernel/security/apparmor/profiles ] || mount -t securityfs securityfs /sys/kernel/security
echo "== enforced profiles (all)"
grep '(enforce)' /sys/kernel/security/apparmor/profiles | sort
echo "== named profiles of interest (any mode)"
grep -Ei 'tcpdump|tshark|dumpcap|dig|nslookup|nc|netcat|frr|zebra|bgpd|ospf|staticd|named|unbound|chrony|hostname|curl|ping|nginx|haproxy|socat|iperf|mtr|traceroute|openssl|nft|ip$|dnsmasq|charon|swanctl|radvd|ssh' /sys/kernel/security/apparmor/profiles | sort
echo "== counts by mode"; sed 's/.*(\(.*\))$/\1/' /sys/kernel/security/apparmor/profiles | sort | uniq -c
mkdir -p /run/systemd /run/log /var/lib/netlab/machines
ip netns add a; ip netns add b
ip link add va type veth peer name vb
ip link set va netns a; ip link set vb netns b
ip -n a addr add 10.9.0.1/24 dev va; ip -n b addr add 10.9.0.2/24 dev vb
ip -n a link set va up; ip -n b link set vb up; ip -n a link set lo up; ip -n b link set lo up
ip netns exec b python3 -m http.server 80 --bind 10.9.0.2 > /dev/null 2>&1 &
ip netns exec b dnsmasq --no-daemon --no-resolv --no-hosts --bind-interfaces --listen-address=10.9.0.2 --address=/x.test/10.9.0.7 > /dev/null 2>&1 &
ln /usr/bin/tcpdump /tmp/hl-tcpdump 2>/dev/null || cp /usr/bin/tcpdump /tmp/hl-tcpdump
sleep 2
traffic() { for i in 1 2 3; do on a curl -s -m 2 -o /dev/null http://10.9.0.2/; done; }
label() { [ -n "$1" ] || { echo "(no process)"; return; }; { cat /proc/$1/attr/apparmor/current 2>/dev/null || cat /proc/$1/attr/current 2>/dev/null; } | tr -d '\0'; }
cap() { # PROG FILE: capture on b's vb while a fetches; prints count read back by both names
  local prog=$1 f=$2 p
  rm -f "$f"
  on b timeout 5 "$prog" -Z root -nn -U -i vb -w "$f" tcp > /tmp/err 2>&1 &
  local bg=$!
  sleep 1.5
  p=$(pgrep -f "$prog -Z root -nn -U -i vb -w $f" | tail -n 1)
  echo "   label: $(label "$p")"
  traffic; sleep 0.5; pkill -f "$prog -Z root -nn -U -i vb -w $f"; wait $bg
  echo "   stderr: $(tr '\n' '|' < /tmp/err)"
  echo "   file: $(ls -l "$f" 2>&1)"
  echo "   read by /usr/bin/tcpdump: $(/usr/bin/tcpdump -nn -r "$f" 2>/dev/null | wc -l) / by hard link: $(/tmp/hl-tcpdump -nn -r "$f" 2>/dev/null | wc -l)"
}
echo "== tcpdump /usr/bin, /tmp/check-XXXXXX.pcap (checklib pcap's name)"; cap /usr/bin/tcpdump "$(mktemp -u /tmp/check-XXXXXX.pcap)"
echo "== tcpdump /usr/bin, /tmp/chk-cap.XXXXXX (no suffix)"; cap /usr/bin/tcpdump "$(mktemp -u /tmp/chk-cap.XXXXXX)"
echo "== tcpdump /usr/bin, /root/x.pcap"; cap /usr/bin/tcpdump /root/x.pcap
echo "== tcpdump /usr/bin, /home/learner/x.pcap"; cap /usr/bin/tcpdump /home/learner/x.pcap
echo "== tcpdump hard link, /tmp/chk-cap.XXXXXX"; cap /tmp/hl-tcpdump "$(mktemp -u /tmp/chk-cap.XXXXXX)"
capnoz() { # PROG: as latency's old check: no -Z root, a root-owned mktemp file
  local prog=$1 f bg
  f=$(mktemp /tmp/chk-plain.XXXXXX)
  on b timeout 5 "$prog" -U -i any -nn -w "$f" tcp > /tmp/err 2>&1 &
  bg=$!; sleep 1.5; traffic; sleep 0.5; pkill -f "$prog -U -i any -nn -w $f"; wait $bg
  echo "   stderr: $(tr '\n' '|' < /tmp/err)"
  echo "   file: $(ls -l "$f" 2>&1) packets: $(/tmp/hl-tcpdump -nn -r "$f" 2>/dev/null | wc -l)"
}
echo "== tcpdump /usr/bin, no -Z root, -i any, root-owned mktemp file (latency's old check)"; capnoz /usr/bin/tcpdump
echo "== tcpdump hard link, no -Z root, -i any, root-owned mktemp file"; capnoz /tmp/hl-tcpdump
echo "== tcpdump plain 'tcpdump' via PATH to stdout (-l)"
on b timeout 4 tcpdump -l -nn -i vb tcp > /tmp/out 2> /tmp/err & bg=$!; sleep 1.5; traffic; wait $bg
echo "   lines: $(wc -l < /tmp/out) stderr: $(tr '\n' '|' < /tmp/err)"
echo "== checklib (this branch): capture, pcap_count, and a capture that can't run"
. /usr/local/lib/netlab/checklib.sh
echo "   NETLAB_TCPDUMP=$NETLAB_TCPDUMP ($(ls -li "$NETLAB_TCPDUMP" /usr/bin/tcpdump 2>&1 | awk '{print $1}' | tr '\n' ' '))"
out=$(capture b vb tcp 4 -- traffic); echo "   capture exit $? lines $(echo -n "$out" | grep -c .)"
f=$(pcap b vb tcp 4 -- traffic); echo "   pcap exit $? pcap_count $(pcap_count "$f") port-80 $(pcap_count "$f" 'port 80') port-81 $(pcap_count "$f" 'port 81')"; rm -f "$f"
out=$(NETLAB_TCPDUMP=/bin/false capture b vb tcp 3 -- traffic); echo "   capture with a tcpdump that can't run: exit $? lines $(echo -n "$out" | grep -c .)"
out=$(capture b nosuchif tcp 3 -- traffic); echo "   capture on a missing interface: exit $? lines $(echo -n "$out" | grep -c .)"
echo "== tshark capture"
on b timeout 5 tshark -i vb -w /tmp/ts.pcapng -f tcp > /tmp/err 2>&1 & bg=$!; sleep 2
echo "   labels: tshark $(label "$(pgrep -x tshark | tail -n1)") dumpcap $(label "$(pgrep -x dumpcap | tail -n1)")"
traffic; wait $bg; echo "   stderr: $(tr '\n' '|' < /tmp/err)"; echo "   tshark -r: $(tshark -r /tmp/ts.pcapng 2>/dev/null | wc -l)"
f=$(mktemp /tmp/check-XXXXXX.pcap); on b timeout 4 /tmp/hl-tcpdump -Z root -nn -U -i vb -w "$f" tcp >/dev/null 2>&1 & bg=$!; sleep 1.5; traffic; wait $bg
echo "   tshark -r of a hard-link capture: $(tshark -r "$f" 2>&1 | wc -l) ($(tshark -r "$f" 2>&1 | head -n 2 | tr '\n' '|'))"
echo "== dig"; echo "   $(on a dig +short +time=2 +tries=1 @10.9.0.2 x.test 2>&1 | tr '\n' '|')"
on a dig +time=4 +tries=1 @10.9.0.99 y.test > /dev/null 2>&1 & bg=$!; sleep 1; echo "   label: $(label "$(pgrep -x dig | tail -n1)")"; wait $bg
echo "== nslookup"; echo "   $(on a nslookup x.test 10.9.0.2 2>&1 | tr '\n' '|')"
on a nslookup -timeout=4 y.test 10.9.0.99 > /dev/null 2>&1 & bg=$!; sleep 1; echo "   label: $(label "$(pgrep -x nslookup | tail -n1)")"; wait $bg
echo "== nc"; on a nc -z -w 2 10.9.0.2 80; echo "   nc -z open port exit $?"; on a nc -z -w 2 10.9.0.2 81; echo "   nc -z closed port exit $?"
echo "   tcp_state open: $(tcp_state a 10.9.0.2 80) closed: $(tcp_state a 10.9.0.2 81)"
on b timeout 5 nc -l 10.9.0.2 9000 > /tmp/ncout 2>&1 & bg=$!; sleep 1; echo "   label: $(label "$(pgrep -x nc | tail -n1)")"
echo hello | on a nc -w 1 10.9.0.2 9000; wait $bg; echo "   nc received: $(cat /tmp/ncout)"
echo "== curl / ping labels"; on a ping -c 1 -W 1 10.9.0.2 > /dev/null; echo "   ping exit $?"
echo "== apparmor denials in the kernel log"; dmesg 2>/dev/null | grep -i 'apparmor="DENIED"' | sed 's/.*apparmor=/apparmor=/' | sort | uniq -c | head -40
echo "== probe done"
'''


def spike_probe() -> None:
    """SPIKE ONLY: prints which AppArmor profiles the runner enforces."""
    build_base("net", CONTENT.parent / "lab-bases")
    out = subprocess.run(
        ["docker", "run", "--rm", "-i", "--privileged", "lab-base-net", "bash", "-s"],
        input=SPIKE_PROBE, capture_output=True, text=True, timeout=600,
    )
    print("===== SPIKE PROBE =====\n" + out.stdout + out.stderr + "===== END PROBE =====", flush=True)
    # The same probe in a container booted as a lab is (systemd as PID 1).
    subprocess.run(["docker", "rm", "-f", "spike-probe"], capture_output=True)
    subprocess.run(
        ["docker", "run", "-d", "--name", "spike-probe", "--hostname", "lab", "--privileged",
         "--cgroupns=private", "--tmpfs", "/run", "--tmpfs", "/run/lock", "lab-base-net", "/sbin/init"],
        check=True, capture_output=True,
    )
    time.sleep(15)
    out = subprocess.run(
        ["docker", "exec", "-i", "spike-probe", "bash", "-s"],
        input=SPIKE_PROBE.replace("ip netns add a; ip netns add b", "findmnt /tmp; sysctl fs.protected_regular; ip netns add a; ip netns add b"),
        capture_output=True, text=True, timeout=600,
    )
    print("===== SPIKE PROBE UNDER SYSTEMD =====\n" + out.stdout + out.stderr + "===== END PROBE =====", flush=True)


# --- Talking to Docker -----------------------------------------------------------


def docker_command() -> str:
    found = shutil.which("docker")
    if not found:
        raise LabError(
            "docker isn't installed or isn't on PATH. Labs need Docker Desktop "
            "(or Docker Engine) running on this machine."
        )
    return found


# What the docker command says, in one version or another, when the engine
# behind it isn't running: the usual state of things just after the computer
# starts, before Docker Desktop has finished starting.
ENGINE_DOWN_SAYS = (
    "failed to connect to the docker api",
    "cannot connect to the docker daemon",
    "error during connect",
    "docker daemon is not running",
)
ENGINE_DOWN = (
    "Docker isn't answering. Start Docker Desktop, wait until it says the "
    "engine is running, and run the same command again."
)


def engine_is_down(message: str) -> bool:
    return any(says in message.lower() for says in ENGINE_DOWN_SAYS)


def docker_environment() -> dict[str, str]:
    """This process's environment, with Docker's default attestations off.

    Docker's builder (buildx) stamps every image it builds with a record of
    the build that holds its time, so an image built twice from the same
    files gets a new ID each time. A lab built FROM a shared base would then
    find a "new" base at every build, rebuild its own layers and leave the
    old image behind untagged. Without the record, an unchanged base keeps
    its ID and the lab comes from Docker's cache. Older builders ignore it.
    """
    return {**os.environ, "BUILDX_NO_DEFAULT_ATTESTATIONS": "1"}


def docker(
    *args: str, timeout: int = CHECK_TIMEOUT_SECONDS, check: bool = True
) -> subprocess.CompletedProcess[str]:
    completed = subprocess.run(
        [docker_command(), *args],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout,
        check=False,
        env=docker_environment(),
    )
    if check and completed.returncode != 0:
        detail = completed.stderr.strip() or completed.stdout.strip()
        if engine_is_down(detail):
            raise LabError(ENGINE_DOWN)
        raise LabError(f"docker {args[0]} failed: {detail}")
    return completed


# A lab may start from a shared base image instead of ubuntu:24.04 (ADR-0018,
# third amendment): its Dockerfile says "FROM lab-base-<name>", alone on its
# line, and the base is built from content/lab-bases/<name>/ first. Docker's
# cache makes that a second or two when nothing in the base has changed, so
# the base is always the one in the content tree, with no version to keep in
# step. A base's name is lowercase letters and digits, with single hyphens
# (Docker's image names are lowercase); FROM itself may be in any case, as
# Docker allows.
BASE_FROM = re.compile(
    r"^(?i:FROM)\s+lab-base-([a-z0-9]+(?:-[a-z0-9]+)*)\s*$", re.MULTILINE
)
# Any FROM line that names a lab base, written so BASE_FROM can read it or
# not: the validator uses it to tell an author when it can't.
NAMES_A_BASE = re.compile(r"^\s*FROM\s+\S*lab-base-", re.MULTILINE | re.IGNORECASE)


def base_named_in(dockerfile: str) -> str | None:
    """The shared base a Dockerfile's text starts from, or None."""
    found = BASE_FROM.search(dockerfile)
    return found.group(1) if found else None


def base_of(lab: Lab) -> str | None:
    """The shared base a lab's Dockerfile starts from, or None."""
    return base_named_in((lab.folder / "Dockerfile").read_text(encoding="utf-8"))


def bases_of(lab: Lab) -> Path:
    """content/lab-bases/ in the lab's own content tree (the lab's folder is
    content/topics/<topic>/exercises/<lab>/), so a lab and its base always
    come from the same checkout."""
    return lab.folder.parents[3] / "lab-bases"


def build_base(
    name: str, bases: Path, quiet: bool = True, children: tuple[str, ...] = ()
) -> None:
    """Builds content/lab-bases/<name>/ as the image lab-base-<name>.

    A base may itself start FROM another base (ADR-0018, fourth amendment:
    the identity base is the network base with more on it). That one is
    built first, and its own before it, so a machine that has none of the
    images (every CI runner) can still build the lab. `children` holds the
    bases that are waiting for this one, so a base that leads back to
    itself is refused instead of followed for ever.
    """
    folder = bases / name
    if not (folder / "Dockerfile").exists():
        raise LabError(
            f"no lab base called {name}: a Dockerfile says FROM lab-base-{name}, "
            f"and {folder.as_posix()}/Dockerfile doesn't exist"
        )
    if name in children:
        loop = " -> ".join([*children[children.index(name) :], name])
        raise LabError(
            f"lab base {name} starts from itself ({loop}): a base's Dockerfile "
            "must start FROM another base, or FROM ubuntu:24.04"
        )
    parent = base_named_in((folder / "Dockerfile").read_text(encoding="utf-8"))
    if parent:
        build_base(parent, bases, quiet, (*children, name))
    args = ["build", "-t", f"lab-base-{name}", str(folder)]
    if quiet:
        args.insert(1, "-q")
    docker(*args, timeout=BUILD_TIMEOUT_SECONDS)


def build_image(lab: Lab, quiet: bool = True) -> None:
    if not (lab.folder / "Dockerfile").exists():
        raise LabError(f"{lab.name} has no Dockerfile")
    base = base_of(lab)
    if base:
        build_base(base, bases_of(lab), quiet)
    args = ["build", "-t", lab.image, str(lab.folder)]
    if quiet:
        args.insert(1, "-q")
    docker(*args, timeout=BUILD_TIMEOUT_SECONDS)


# A lab that attaches things to the machine Docker runs on (disks, say) can
# put a script here to let go of them. It runs just before the container is
# removed, because removing a container doesn't detach its loop devices.
TEARDOWN = "/usr/local/lib/lab/teardown.sh"


def is_running(name: str) -> bool:
    found = docker("inspect", "-f", "{{.State.Running}}", name, timeout=30, check=False)
    return found.returncode == 0 and found.stdout.strip() == "true"


@dataclass(frozen=True)
class Found:
    """A lab's container, as Docker has it."""

    # "running", or one of the ways of not running: "exited" (it stopped,
    # as every container does when Docker or the computer restarts),
    # "paused" (the pause button in Docker Desktop), "created", "dead".
    status: str
    # The image it was started from: "lab-<topic>-<exercise>:r<rev>".
    image: str


def find_container(name: str) -> Found | None:
    """The container of that name, or None when there isn't one."""
    found = docker(
        "container",
        "inspect",
        "-f",
        "{{.State.Status}}|{{.Config.Image}}",
        name,
        timeout=30,
        check=False,
    )
    if found.returncode != 0:
        detail = found.stderr.strip() or found.stdout.strip()
        if "no such container" in detail.lower():
            return None
        if engine_is_down(detail):
            raise LabError(ENGINE_DOWN)
        raise LabError(f"docker couldn't say whether {name} exists: {detail}")
    status, _, image = found.stdout.strip().partition("|")
    return Found(status, image)


def remove_container(name: str) -> None:
    """Removes a lab's container, after its teardown script if it has one."""
    if is_running(name):
        docker(
            "exec",
            name,
            "bash",
            "-c",
            f"[ -x {TEARDOWN} ] && {TEARDOWN} || true",
            timeout=60,
            check=False,
        )
    docker("rm", "-f", name, check=False)


# A lab's disks are image files under this folder in its container, attached
# to Docker's machine as loop devices by the lab's own boot script (the
# storage labs' disks.sh is the pattern, in content/README.md).
LAB_DISKS = "/var/lib/lab/"

# Lets go of lab disks nobody can be using any more. A container that goes
# away without its teardown script (removed from the Docker Desktop window,
# or stopped by a restart) leaves its loop devices attached to Docker's
# machine, and a later lab can then pick up the dead lab's disk instead of
# its own. This runs in a helper container that can see the whole machine.
#
# A disk is let go of only when the filesystem its image file is on isn't
# mounted anywhere on the machine: that filesystem was a container's own, so
# the container is gone or stopped, and nothing can reach the file again. A
# running lab's disks never qualify, whatever the container is called.
#
# A lab may build another device on top of its disk: an LVM volume, or the
# triage lab's data disk (both are device-mapper devices). Such a device
# holds the disk open, so the disk can't be let go of until the device on
# top is removed. The helper removes those first, and only from on top of a
# disk it has already found stale.
# $1 is "detach"; anything else only reports. Prints "stale DEVICE FILE" for
# each disk it let go of, "in-use DEVICE FILE" for each it left alone.
STALE_DISKS = (
    """
# Two things must hold, or nothing below can be trusted. This container must
# see every process on Docker's machine (then this shell isn't process 1),
# and a file must report the device of the filesystem it is on (true when
# all of an image's layers are on one disk, as Docker keeps them).
[ "$$" != 1 ] || { echo "abort: no view of the machine's processes"; exit 0; }
mine=$(awk '$5 == "/" { print $3 }' /proc/self/mountinfo | tail -1)
[ -n "$mine" ] && [ "$mine" = "$(stat -c '%Hd:%Ld' /usr/bin/env)" ] \\
  || { echo "abort: files don't report their filesystem's device"; exit 0; }
# Removes every device-mapper device built on the block device named $1
# (loop3, dm-2), whatever is built on top of each one first. Without
# dmsetup in the image, or if a device won't go, it leaves things as they
# are: the disk is then only marked, to be let go of once nothing holds it.
release() {
  # Its own variables: it calls itself, and the loop below it uses "name".
  local holder dm
  command -v dmsetup > /dev/null 2>&1 || return 0
  for holder in /sys/block/"$1"/holders/dm-*; do
    [ -e "$holder/dm/name" ] || continue
    dm=$(cat "$holder/dm/name")
    release "${holder##*/}"
    dmsetup remove --noudevsync "$dm" 2>/dev/null || true
  done
}
for backing in /sys/block/loop*/loop/backing_file; do
  [ -e "$backing" ] || continue
  name=${backing#/sys/block/}
  name=${name%%/*}
  dev=/dev/$name
  case "$(cat "$backing" 2>/dev/null)" in LAB_DISKS*) ;; *) continue ;; esac
  [ -e "$dev" ] || mknod "$dev" b 7 "${name#loop}" 2>/dev/null || continue
  # Hold the device open while deciding. As long as it is held, the kernel
  # won't detach it, so it can't be handed to another lab between the look
  # and the letting go (tried on Docker Desktop, 2026-11-11).
  { exec 9< "$dev"; } 2>/dev/null || continue
  file=$(cat "$backing" 2>/dev/null)
  on=$(losetup -n -O BACK-MAJ:MIN "$dev" 2>/dev/null | tr -d ' ')
  case "$file" in
    LAB_DISKS*)
      if [ -n "$on" ]; then
        # Is the filesystem that file is on still mounted anywhere?
        if awk '{ print $3 }' /proc/[0-9]*/mountinfo 2>/dev/null | grep -qxF "$on"; then
          echo "in-use $dev $file"
        else
          if [ "$1" = detach ]; then
            release "$name"
            losetup -d "$dev"
          fi
          echo "stale $dev $file"
        fi
      fi
      ;;
  esac
  exec 9<&-
done
exit 0
"""
).replace("LAB_DISKS", LAB_DISKS)


def has_disks(lab: Lab) -> bool:
    """Whether the lab attaches things to Docker's machine: such a lab ships
    a teardown script that lets go of them."""
    return (lab.folder / "teardown.sh").exists()


def detach_stale_disks(lab: Lab) -> list[str]:
    """Lets go of the disks dead labs left attached; returns their devices.

    Best effort: if the helper can't run, or can't be sure, nothing is
    touched and nothing is reported.
    """
    try:
        done = docker(
            "run",
            "--rm",
            "--privileged",
            # The helper has to see every process on Docker's machine.
            "--pid=host",
            lab.image,
            "bash",
            "-c",
            STALE_DISKS,
            "stale-disks",
            "detach",
            timeout=120,
            check=False,
        )
    except subprocess.TimeoutExpired:
        return []
    return [
        line.split()[1]
        for line in done.stdout.splitlines()
        if line.startswith("stale ") and len(line.split()) >= 2
    ]


def run_arguments(lab: Lab, name: str, role: str = "learner") -> list[str]:
    """The `docker run` arguments for a lab's container."""
    args = ["run", "-d", "--name", name, "--hostname", "lab"]
    args += ["--label", f"{LABEL_LAB}={lab.name}", "--label", f"{LABEL_ROLE}={role}"]
    if lab.init == "systemd":
        # systemd has to be PID 1, own a writable cgroup tree and have /run as
        # a tmpfs. A private cgroup namespace gives it a tree of its own, so
        # the limits a lab sets (MemoryMax=, CPUQuota=) apply inside the
        # container the way they do on a server; sharing the host's tree
        # doesn't (tried on Docker Desktop, 2026-11-09).
        args += [
            "--privileged",
            "--cgroupns=private",
            "--tmpfs",
            "/run",
            "--tmpfs",
            "/run/lock",
            lab.image,
            "/sbin/init",
        ]
    else:
        args += [lab.image]
    return args


def start_container(lab: Lab, name: str | None = None) -> str:
    """Starts a fresh container for the lab, booted if it boots; returns its name.

    Whatever container had that name is removed first, with the work in it:
    `start` only comes here when there is none, or when asked with --fresh.
    A name of its own means a contract run's throwaway container.
    """
    role = "test" if name else "learner"
    name = name or lab.container
    remove_container(name)
    docker(*run_arguments(lab, name, role), timeout=120)
    if lab.init == "systemd":
        wait_for_boot(name)
    return name


def restart_container(lab: Lab, found: Found) -> None:
    """Starts a lab's stopped container again, keeping everything in it.

    A container keeps its files when it stops, so this is a reboot of the
    lab's server, not a new one. Tried on all 79 labs with their solutions
    applied and the container killed (2026-11-10): every one booted again,
    77 within seven seconds and two storage labs after a minute and a half
    (systemd waits that long for a disk named in fstab), and 67 still passed
    every check. The other 12 had lost only what a reboot loses: a process
    started by hand, a mount, a control group, files on a tmpfs.
    """
    if found.status == "paused":
        docker("unpause", lab.container, timeout=60)
        return
    docker("start", lab.container, timeout=120)
    if lab.init == "systemd":
        wait_for_boot(lab.container)


# What `systemctl is-system-running` says once boot is over: everything is up,
# or everything is up except a unit that failed (a lab may plant one).
BOOTED = {"running", "degraded"}


def wait_for_boot(
    container: str,
    timeout: float = BOOT_TIMEOUT_SECONDS,
    clock: Callable[[], float] = time.monotonic,
    pause: Callable[[float], None] = time.sleep,
) -> str:
    """Waits until systemd in the container has finished booting; returns its state.

    Checks run too early would see services that haven't started yet.
    """
    deadline = clock() + timeout
    state = "unknown"
    while True:
        completed = exec_in(container, "systemctl is-system-running", timeout=15)
        state = completed.stdout.strip() or completed.stderr.strip() or state
        if state in BOOTED:
            return state
        if clock() >= deadline:
            # Name the jobs still running, so a boot that hangs on CI says
            # which unit it was waiting for.
            jobs = exec_in(container, "systemctl list-jobs --no-pager", timeout=15)
            waiting = (jobs.stdout or jobs.stderr).strip() or "(no job list)"
            # And what each unit still starting has logged, since that's
            # where the reason is.
            units = [
                line.split()[1]
                for line in jobs.stdout.splitlines()[1:]
                if len(line.split()) >= 4 and line.split()[1].endswith(".service")
            ]
            logs = ""
            for unit in units[:3]:
                tail = exec_in(
                    container, f"journalctl -b -u {unit} --no-pager -n 40", timeout=15
                )
                logs += f"\n--- journal of {unit} ---\n{tail.stdout.strip()}"
            raise LabError(
                f"{container} didn't finish booting in {timeout:g} s "
                f"(systemd says: {state}); jobs still running:\n{waiting}{logs}"
            )
        pause(0.5)


def exec_in(
    container: str,
    command: str,
    user: str = "root",
    timeout: int = CHECK_TIMEOUT_SECONDS,
) -> subprocess.CompletedProcess[str]:
    return docker(
        "exec",
        "-u",
        user,
        "-w",
        HOME,
        container,
        "bash",
        "-c",
        command,
        timeout=timeout,
        check=False,
    )


def apply_script(container: str, script: Path) -> None:
    """Runs a solution or known-wrong fix inside the container, as the learner."""
    with tempfile.TemporaryDirectory() as workdir:
        copy = Path(workdir) / "apply.sh"
        # Scripts are stored with LF, but a Windows checkout may have CRLF.
        copy.write_bytes(script.read_bytes().replace(b"\r\n", b"\n"))
        docker("cp", str(copy), f"{container}:/tmp/apply.sh", timeout=60)
    result = exec_in(
        container, "bash /tmp/apply.sh", user=LEARNER, timeout=APPLY_TIMEOUT_SECONDS
    )
    if result.returncode != 0:
        detail = (result.stderr.strip() or result.stdout.strip())[-2000:]
        raise LabError(
            f"{script.name} failed in the container "
            f"(exit {result.returncode}):\n{detail}"
        )


# --- Running checks ---------------------------------------------------------------


@dataclass(frozen=True)
class CheckResult:
    id: str
    description: str
    passed: bool
    # Why it failed, for the author and the learner's terminal; not sent.
    detail: str
    # What the check's command printed (the start of it), for an author
    # asking why a known-wrong fix passed.
    output: str = ""
    # True when it failed only because its time ran out, which refuses
    # nothing: a known-wrong fix must be refused by a check's own answer.
    timed_out: bool = False


def evaluate(expect: Expect | None, stdout: str, exit_status: int) -> tuple[bool, str]:
    """Whether a command's output satisfies the expectation, and if not, why."""
    output = stdout.strip()
    if expect is None:
        return (exit_status == 0, f"exit status {exit_status}")
    wanted_exit = expect.exit if expect.exit is not None else 0
    if exit_status != wanted_exit:
        return (False, f"exit status {exit_status}, wanted {wanted_exit}")
    if expect.equals is not None and output != expect.equals.strip():
        return (False, f"printed {output!r}, wanted {expect.equals.strip()!r}")
    if expect.contains is not None and expect.contains not in output:
        return (False, f"printed {output!r}, which lacks {expect.contains!r}")
    if expect.not_contains is not None and expect.not_contains in output:
        return (False, f"printed {output!r}, which contains {expect.not_contains!r}")
    if expect.matches is not None and not re.search(expect.matches, output):
        return (False, f"printed {output!r}, which doesn't match /{expect.matches}/")
    numeric = {"lt": expect.lt, "lte": expect.lte, "gt": expect.gt, "gte": expect.gte}
    if any(bound is not None for bound in numeric.values()):
        # The first number in the output, so "85% /var" reads as 85.
        found = re.search(r"-?\d+(?:\.\d+)?", output)
        if not found:
            return (False, f"printed {output!r}, which isn't a number")
        value = float(found.group())
        if numeric["lt"] is not None and not value < numeric["lt"]:
            return (False, f"{value:g} is not below {numeric['lt']:g}")
        if numeric["lte"] is not None and not value <= numeric["lte"]:
            return (False, f"{value:g} is above {numeric['lte']:g}")
        if numeric["gt"] is not None and not value > numeric["gt"]:
            return (False, f"{value:g} is not above {numeric['gt']:g}")
        if numeric["gte"] is not None and not value >= numeric["gte"]:
            return (False, f"{value:g} is below {numeric['gte']:g}")
    return (True, "ok")


def exec_within(
    container: str, command: str, seconds: int
) -> subprocess.CompletedProcess[str]:
    """Runs a check's command in the container as root, stopped there by
    coreutils' `timeout` once it has run for that many seconds."""
    return docker(
        "exec",
        "-u",
        "root",
        "-w",
        HOME,
        container,
        "timeout",
        "-k",
        str(STOP_GRACE_SECONDS),
        str(seconds),
        "bash",
        "-c",
        command,
        timeout=seconds + STOP_GRACE_SECONDS + DOCKER_GRACE_SECONDS,
        check=False,
    )


def out_of_time(seconds: int) -> str:
    """Why a check failed when it ran out of time: for the learner and the author."""
    return (
        f"ran out of time: this check has {seconds} seconds, and was stopped "
        "when they were up. Something it runs may be stuck, or the computer "
        "may have been busy"
    )


def run_check(
    container: str, check: LabCheck, clock: Callable[[], float] = time.monotonic
) -> CheckResult:
    """Runs one check within its time limit and says whether it passed."""
    started = clock()
    try:
        completed = exec_within(container, check.command, check.timeout)
    except subprocess.TimeoutExpired:
        # Docker itself gave no answer, even after the grace it is given.
        return CheckResult(
            check.id,
            check.description,
            False,
            out_of_time(check.timeout),
            timed_out=True,
        )
    # A check may exit 124 or 137 by itself, quickly (its own `timeout`, or a
    # program the kernel killed); only after the whole limit was it stopped.
    if (
        completed.returncode in STOPPED_BY_TIMEOUT
        and clock() - started >= check.timeout
    ):
        return CheckResult(
            check.id,
            check.description,
            False,
            out_of_time(check.timeout),
            timed_out=True,
        )
    passed, detail = evaluate(check.expect, completed.stdout, completed.returncode)
    if not passed and completed.stderr.strip():
        detail += f"; stderr: {completed.stderr.strip()[:300]}"
    output = completed.stdout.strip()[:300]
    return CheckResult(check.id, check.description, passed, detail, output)


# A known-wrong fix's first line may name the checks that must refuse it
# (ADR-0018, fifth amendment): "# fails: CHECK-ID [CHECK-ID ...]".
FAILS_LINE = re.compile(r"^#\s*fails:\s*(\S.*?)\s*$")


def named_in(script: str) -> list[str] | None:
    """The check ids a known-wrong fix names on its first line, in the order
    written, repeats kept (the validator refuses them); None when it names
    none, and is then tested the old way: at least one check must fail."""
    lines = script.splitlines()
    match = FAILS_LINE.match(lines[0]) if lines else None
    return match.group(1).split() if match else None


def run_checks(
    lab: Lab,
    container: str,
    each: Callable[[CheckResult], None] = lambda _: None,
) -> list[CheckResult]:
    """Runs every check in order; `each` hears about each result as it comes."""
    results: list[CheckResult] = []
    for check in lab.checks:
        result = run_check(container, check)
        each(result)
        results.append(result)
    return results


def result_json(lab: Lab, results: list[CheckResult]) -> dict[str, object]:
    """What the learner pastes into the site: which checks passed, nothing else."""
    return {
        "lab": lab.name,
        "rev": lab.exercise.rev,
        "checker": CHECKER_VERSION,
        "checked_at": datetime.now(UTC).replace(microsecond=0).isoformat(),
        "passed": sum(result.passed for result in results),
        "total": len(results),
        "checks": [{"id": result.id, "passed": result.passed} for result in results],
    }


def title_of(check: CheckResult) -> str:
    return check.description.strip().splitlines()[0]


def print_results(
    results: list[CheckResult],
    show_detail: bool,
    say: Callable[[str], None] = print,
) -> None:
    for result in results:
        mark = "PASS" if result.passed else "FAIL"
        line = f"  {mark}  {title_of(result)}"
        if show_detail and not result.passed:
            line += f"\n        {result.detail}"
        say(line)


# --- The learner's shell ----------------------------------------------------------

# What standard input can be, as far as opening a shell goes.
CONSOLE = "console"  # a real terminal: Docker can give a prompt through it
GIT_BASH_WINDOW = "git-bash-window"  # Git Bash's own window, with no console
NOT_A_TERMINAL = "not-a-terminal"  # a pipe or a file: commands sent in


def is_git_bash_pipe(pipe_name: str) -> bool:
    r"""Whether a Windows pipe of that name is Git Bash's terminal window.

    Git Bash's window (mintty) isn't a Windows console. To a Windows program
    such as docker, what the learner types there arrives through a pipe that
    Git Bash names like "\msys-1888ae32e00d56aa-pty0-from-master". Recent
    versions of Git for Windows put a real console behind the window, and
    then there is no such pipe.
    """
    name = pipe_name.lower()
    return ("msys-" in name or "cygwin-" in name) and "-pty" in name


def windows_input_kind(handle: int) -> str:
    """What a Windows file handle is: see terminal_kind."""
    import ctypes
    from ctypes import wintypes

    kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel32.GetConsoleMode.argtypes = [wintypes.HANDLE, wintypes.LPDWORD]
    kernel32.GetConsoleMode.restype = wintypes.BOOL
    kernel32.GetFileInformationByHandleEx.argtypes = [
        wintypes.HANDLE,
        ctypes.c_int,
        wintypes.LPVOID,
        wintypes.DWORD,
    ]
    kernel32.GetFileInformationByHandleEx.restype = wintypes.BOOL
    # A console is the only thing that has a console mode. This is the test
    # Docker itself applies; isatty() isn't enough, since it is also true of
    # the "nul" device.
    mode = wintypes.DWORD()
    if kernel32.GetConsoleMode(handle, ctypes.byref(mode)):
        return CONSOLE
    # Otherwise ask for the handle's name: FileNameInfo (2) fills in a length
    # in bytes, then the name as UTF-16.
    buffer = ctypes.create_string_buffer(4 + 2 * 1024)
    if kernel32.GetFileInformationByHandleEx(handle, 2, buffer, len(buffer)):
        length = int.from_bytes(buffer.raw[:4], "little")
        name = buffer.raw[4 : 4 + length].decode("utf-16-le", errors="replace")
        if is_git_bash_pipe(name):
            return GIT_BASH_WINDOW
    return NOT_A_TERMINAL


def terminal_kind(stream: object) -> str:
    """What a stream (standard input) is: CONSOLE, GIT_BASH_WINDOW or
    NOT_A_TERMINAL. An interactive shell needs the first."""
    try:
        descriptor = stream.fileno()  # type: ignore[attr-defined]
    except AttributeError, OSError, ValueError:
        return NOT_A_TERMINAL
    if os.name != "nt":
        return CONSOLE if os.isatty(descriptor) else NOT_A_TERMINAL
    import msvcrt

    try:
        return windows_input_kind(msvcrt.get_osfhandle(descriptor))
    except OSError:
        return NOT_A_TERMINAL


def shell_arguments(container: str, interactive: bool) -> list[str]:
    """The `docker exec` arguments that open bash in a lab as the learner.

    Python hands these to docker as a list, one argument each, so no shell
    in between gets to rewrite them. That matters in Git Bash, which turns
    an argument like /home/learner into C:/Program Files/Git/home/learner
    on its way to a Windows program, and docker then refuses the path.
    """
    # -i keeps standard input open; -t asks for a terminal in the container,
    # which is what gives a prompt, and only works from a real terminal.
    flags = ["-it"] if interactive else ["-i"]
    return ["exec", *flags, "-u", LEARNER, "-w", HOME, container, "bash"]


def run_attached(*args: str) -> int:
    """Runs docker joined to this terminal, until it ends; returns its exit status."""
    # Docker Desktop ends an interactive command with a "What's next" tip
    # about another of its products; this setting keeps that off the screen.
    quiet = {**os.environ, "DOCKER_CLI_HINTS": "false"}
    try:
        return subprocess.run(
            [docker_command(), *args], check=False, env=quiet
        ).returncode
    except KeyboardInterrupt:
        # Ctrl+C normally goes to the program in the lab's shell. If it
        # reached us instead, the shell is over.
        return 130


# --- Commands ---------------------------------------------------------------------


def cmd_list(_: argparse.Namespace) -> int:
    labs = find_labs()
    if not labs:
        print("No labs yet.")
        return 0
    for topic_id, exercise_id in labs:
        print(f"{topic_id} {exercise_id}")
    return 0


def command(verb: str, lab: Lab) -> str:
    """The line that runs one of this tool's commands on a lab."""
    return f"{RUN} {verb} {lab.topic_id} {lab.exercise.id}"


def revision_changed(lab: Lab, found: Found) -> str:
    """What to say when a lab's container was started from another revision."""
    return (
        f"{lab.name} has changed since you started it: your container is from "
        f"{found.image}, and the lab is now {lab.image}. The checks are for the "
        "new version, so the old container can't be checked against them. "
        "Begin the lab again (this removes the old container and the work in "
        f"it) with:\n\n    {command('start --fresh', lab)}"
    )


def print_next_steps(lab: Lab) -> None:
    print("Open a shell in it with:\n")
    print(f"    {command('shell', lab)}\n")
    print("When you think you're done, run the checks with:\n")
    print(f"    {command('check', lab)}\n")
    print("When you've finished with the lab, stop it with:\n")
    print(f"    {command('stop', lab)}\n")


def clear_stale_disks(lab: Lab) -> None:
    """Before a lab with disks boots: lets go of the disks that labs no
    longer running left attached, and says so."""
    if not has_disks(lab):
        return
    freed = detach_stale_disks(lab)
    if freed:
        print(
            f"Let go of {len(freed)} disk(s) that a lab no longer running had "
            "left attached to Docker's machine."
        )


def cmd_start(args: argparse.Namespace) -> int:
    lab = load_lab(args.topic, args.exercise)
    found = find_container(lab.container)
    if found is None or args.fresh:
        print(f"Building {lab.image} (the first time takes a minute)...")
        build_image(lab)
        if found is not None:
            # Only now, with the new image built: a build that fails leaves
            # the old container, and the work in it, where they were.
            print(f"Removing {lab.container} and the work in it, as --fresh asks.")
            remove_container(lab.container)
        # After the old container has gone, so its disks count as stale even
        # when it couldn't run its teardown script: a paused container can't
        # run anything, and it would leave two of each disk for the new one.
        clear_stale_disks(lab)
        try:
            start_container(lab)
        except LabError, subprocess.TimeoutExpired, KeyboardInterrupt:
            # A new lab that didn't come up has no work in it. Leave nothing
            # behind, or the next `start` would find it and call it running.
            remove_container(lab.container)
            raise
        print(f"\n{lab.exercise.title}: the lab is running, as new.\n")
        print_next_steps(lab)
        return 0
    if found.image != lab.image:
        raise LabError(revision_changed(lab, found))
    if found.status == "running":
        print(f"{lab.exercise.title}: the lab is already running, with your work")
        print("in it. Nothing was changed.\n")
    else:
        was = "paused" if found.status == "paused" else "stopped"
        print(f"{lab.name} was {was}. Starting it again, with your work in it...")
        if was == "stopped" and has_disks(lab):
            print("(A lab with disks takes a minute or two to boot again.)")
            # Its own disks from before it stopped are among the stale ones:
            # the boot attaches them afresh, and two of each would confuse it.
            clear_stale_disks(lab)
        try:
            restart_container(lab, found)
        except LabError as error:
            raise LabError(
                f"{error}\n\nThe lab didn't come back. If trying once more "
                "doesn't help, begin it again (this removes the container and "
                f"the work in it) with:\n\n    {command('start --fresh', lab)}"
            ) from None
        print(f"\n{lab.exercise.title}: the lab is running again.\n")
        if was == "stopped":
            # A stopped container is a server that was switched off: what was
            # on its disk is still there, what was only in memory is not.
            print("It came back the way a server comes back from a reboot: the")
            print("files and settings in it are as you left them.")
            if has_disks(lab):
                print("Whatever was only running, or only mounted, when it stopped")
                print("may need doing again (sudo mount -a mounts the disks again).")
            else:
                # Only the storage labs have taught mounting by then.
                print("Whatever was only running when it stopped, such as a")
                print("program you had started by hand, may need starting again.")
            print("Run the checks to see where you stand.\n")
    print_next_steps(lab)
    print("To throw the work away and begin the lab again:\n")
    print(f"    {command('start --fresh', lab)}\n")
    return 0


def running_container(lab: Lab) -> None:
    """Makes sure the lab's container is there, current and running; says
    what to do when it isn't. Nothing it advises removes the learner's work."""
    found = find_container(lab.container)
    if found is None:
        raise LabError(
            f"{lab.name} hasn't been started. Start it with:\n\n"
            f"    {command('start', lab)}"
        )
    if found.image != lab.image:
        raise LabError(revision_changed(lab, found))
    if found.status != "running":
        if found.status == "paused":
            was, why = "paused", "the pause button in Docker Desktop does that"
        else:
            was, why = (
                "stopped",
                "Docker Desktop or the computer was restarted, perhaps",
            )
        raise LabError(
            f"{lab.name} is {was}: its container is still there, with your "
            f"work in it, but it isn't running ({why}). Start it again, which "
            f"keeps the work, with:\n\n    {command('start', lab)}"
        )


# What `shell` says from Git Bash's own window when no console is behind it.
NO_CONSOLE = """this window can't hold the lab's shell.

Git Bash's own window isn't a Windows console, and Docker needs one to give
you a prompt inside the lab. Open PowerShell or Windows Terminal instead, go
to the repository folder with cd, and run the same command there:

    {shell}

Nothing is wrong with the lab: it is still running, with your work in it."""


def cmd_shell(args: argparse.Namespace) -> int:
    lab = load_lab(args.topic, args.exercise)
    running_container(lab)
    kind = terminal_kind(sys.stdin)
    if kind == GIT_BASH_WINDOW:
        raise LabError(NO_CONSOLE.format(shell=command("shell", lab)))
    if kind == NOT_A_TERMINAL:
        # Commands sent in on standard input (a pipe or a file): run them
        # and say nothing else, so the output is only theirs.
        return run_attached(*shell_arguments(lab.container, interactive=False))
    print(f"{lab.exercise.title}: you're in the lab now, as the user {LEARNER}.")
    print("Type exit when you want to come back to your own terminal.\n", flush=True)
    status = run_attached(*shell_arguments(lab.container, interactive=True))
    print("\nYou're back in your own terminal. The lab is still running.")
    print(f"  Run its checks:  {command('check', lab)}")
    print(f"  Go back in:      {command('shell', lab)}")
    print(f"  Stop it:         {command('stop', lab)}")
    return status


def say_now(line: str) -> None:
    """Prints a line at once, even when the output goes to a pipe or a file."""
    print(line, flush=True)


def cmd_check(args: argparse.Namespace) -> int:
    lab = load_lab(args.topic, args.exercise)
    running_container(lab)
    say_now(f"{lab.exercise.title}\n")
    slowest = max(check.timeout for check in lab.checks)
    if slowest > CHECK_TIMEOUT_SECONDS:
        # A check that boots a VM can be quiet for a minute or two, which
        # would look like a tool that has stuck.
        say_now(
            "Some of these checks run something slow and may take up to "
            f"{slowest} seconds each. Each line appears when its check is done.\n"
        )
    results = run_checks(
        lab,
        lab.container,
        each=lambda result: print_results([result], show_detail=True, say=say_now),
    )
    passed = sum(result.passed for result in results)
    print(f"\n{passed} of {len(results)} checks passed.")
    result = result_json(lab, results)
    encoded = json.dumps(result, separators=(",", ":"))
    print("\nPaste this into the lab's box on the site to record it:\n")
    print(encoded)
    if args.json:
        Path(args.json).write_text(
            json.dumps(result, indent=2) + "\n", encoding="utf-8"
        )
        print(f"\nSaved to {args.json}")
    # A lab left running keeps using the computer (some are busy on purpose).
    print("\nThe lab is still running, with your work in it.")
    print(f"  Go back in:  {command('shell', lab)}")
    print(f"  Stop it when you've finished with it:  {command('stop', lab)}")
    return 0 if passed == len(results) else 1


@dataclass(frozen=True)
class Started:
    """A container this tool started, as `docker ps` lists it."""

    name: str
    # "running", "exited", "paused", "created"...
    state: str
    # "topic/exercise"
    lab: str
    # "learner" or "test"
    role: str


def started_containers() -> list[Started]:
    """Every container on this machine that carries this tool's labels."""
    listed = docker(
        "ps",
        "-a",
        "--filter",
        f"label={LABEL_LAB}",
        "--format",
        "{{.Names}}|{{.State}}|"
        f'{{{{.Label "{LABEL_LAB}"}}}}|{{{{.Label "{LABEL_ROLE}"}}}}',
        timeout=30,
    )
    found = []
    for line in listed.stdout.splitlines():
        parts = line.strip().split("|")
        if len(parts) == 4:
            found.append(Started(*parts))
    return sorted(found, key=lambda started: (started.role, started.lab))


# Docker's words for a container's state, in the words this tool uses.
STATE_WORDS = {"running": "running", "exited": "stopped", "paused": "paused"}


def cmd_status(_: argparse.Namespace) -> int:
    started = started_containers()
    if not started:
        print("No lab is running or stopped on this machine: nothing to stop.")
        return 0
    print("The labs on this machine:\n")
    for one in started:
        state = STATE_WORDS.get(one.state, one.state)
        whose = "" if one.role == "learner" else "   (a test run's)"
        print(f"  {state:8} {one.lab.replace('/', ' ')}{whose}")
    print(f"\nGo into a running one:  {RUN} shell <topic> <exercise>")
    print(f"Start a stopped one:    {RUN} start <topic> <exercise>")
    print(f"Stop one:               {RUN} stop <topic> <exercise>")
    print(f"Stop them all:          {RUN} stop --all")
    if any(one.role != "learner" for one in started):
        print(f"...and the test runs':  {RUN} stop --all --tests")
    print("\nStarting a stopped lab keeps the work in it. Stopping a lab removes")
    print("its container and the work in it.")
    return 0


def cmd_stop(args: argparse.Namespace) -> int:
    if args.all:
        if args.topic or args.exercise:
            raise LabError("stop --all takes no lab name: it stops every lab")
        return stop_all(include_tests=args.tests)
    if not (args.topic and args.exercise):
        raise LabError("stop needs a topic and an exercise, or --all")
    lab = load_lab(args.topic, args.exercise)
    found = find_container(lab.container)
    if found is None:
        print(f"{lab.name} isn't started: there is nothing to stop.")
        return 0
    remove_container(lab.container)
    if found.status != "running":
        # A lab that had already stopped couldn't run its teardown script.
        clear_stale_disks(lab)
    print(f"Stopped {lab.name}: its container, and the work in it, are removed.")
    return 0


def stop_all(include_tests: bool) -> int:
    """Removes every container `start` made, and with --tests what `test` left."""
    started = started_containers()
    mine = [one for one in started if include_tests or one.role == "learner"]
    for one in mine:
        remove_container(one.name)
        print(f"Stopped {one.lab}: its container, and the work in it, are removed.")
    if not mine:
        print("No lab is running or stopped on this machine: nothing to stop.")
    left = len(started) - len(mine)
    if left:
        print(
            f"\n{left} container(s) of a test run are still here. A test removes "
            "its own when it ends; if one was cut short, remove what it left "
            f"with:\n\n    {RUN} stop --all --tests"
        )
    return 0


@dataclass
class ContractReport:
    lab: str
    problems: list[str]
    # What the run printed, kept so parallel runs can print each lab's whole.
    log: list[str] = field(default_factory=list)
    # True when this is the second run, on its own, after the checker gave
    # up on the first in the crowd.
    retried: bool = False
    # How long the contract took, printed in the summary so a CI run's logs
    # can refresh tools/lab-seconds.json.
    seconds: float = 0.0

    @property
    def ok(self) -> bool:
        return not self.problems

    @property
    def gave_up(self) -> bool:
        """The contract wasn't tested: the checker itself stopped (a boot
        that didn't finish, a build that ran out of time), rather than a
        check that failed or a wrong fix that passed."""
        return bool(self.problems) and all(
            problem.startswith("labcheck: ") for problem in self.problems
        )


def restart_trial(
    lab: Lab, container: str, verbose: bool, say: Callable[[str], None]
) -> list[str]:
    """The restart trial (ADR-0018, third amendment): the container with the
    solution in it is restarted, as Docker Desktop or the computer restarts
    a learner's lab, and every check must pass again. Returns the problems:
    each check that fails now, which means the fix didn't last."""
    say("  restart trial: docker restart, then every check must pass again")
    docker("restart", container, timeout=RESTART_TIMEOUT_SECONDS)
    if lab.init == "systemd":
        wait_for_boot(container)
    again = run_checks(lab, container)
    if verbose:
        print_results(again, show_detail=True, say=say)
    return [
        f"the fix didn't survive a restart: after docker restart, {result.id} "
        f"fails: {result.detail}"
        for result in again
        if not result.passed
    ]


def named_wrong_fix(
    lab: Lab,
    scratch: str,
    wrong: Path,
    names: list[str],
    say: Callable[[str], None],
) -> list[str]:
    """A known-wrong fix that names its checks (ADR-0018, fifth amendment):
    applied to a fresh container, then only the named checks run, and each
    must refuse it by its own answer. Running out of time refuses nothing."""
    say(f"  {wrong.name}: must fail {', '.join(names)}")
    start_container(lab, scratch)
    apply_script(scratch, wrong)
    problems = []
    for check in [check for check in lab.checks if check.id in names]:
        result = run_check(scratch, check)
        if result.timed_out:
            problems.append(
                f"wrong/{wrong.name}: {check.id} ran out of time instead of "
                "refusing the fix; make it give up and say why"
            )
        elif result.passed:
            problems.append(
                f"wrong/{wrong.name} passes {check.id}, the check it names; "
                f"it printed: {result.output or '(nothing)'}"
            )
        else:
            say(f"    fails {check.id}")
    return problems


def named_checks_stand_alone(
    lab: Lab,
    scratch: str,
    solution: Path,
    named: dict[Path, list[str] | None],
    say: Callable[[str], None],
) -> list[str]:
    """Every check a wrong fix names must pass on the solved lab when it runs
    first and alone, since that is how it runs against a wrong fix: it may
    not lean on what an earlier check waited for or changed."""
    wanted = {name for names in named.values() if names for name in names}
    problems = []
    for check in [check for check in lab.checks if check.id in wanted]:
        say(f"  {check.id}, first and alone on the solved lab: must pass")
        start_container(lab, scratch)
        apply_script(scratch, solution)
        result = run_check(scratch, check)
        if not result.passed:
            problems.append(
                f"after solution.sh, {check.id} fails when it runs first and "
                f"alone: {result.detail}"
            )
    return problems


def test_lab(
    lab: Lab,
    verbose: bool = True,
    say: Callable[[str], None] = print,
) -> ContractReport:
    """The contract: pristine fails, the solution passes, every wrong fix fails."""
    problems: list[str] = []
    if not verbose:
        say = lambda _: None  # noqa: E731
    say(f"== {lab.name}")
    say("  building the image...")
    build_image(lab)
    scratch = f"{lab.container}-test"
    try:
        say("  pristine container: the checks must not all pass")
        start_container(lab, scratch)
        pristine = run_checks(lab, scratch)
        if all(result.passed for result in pristine):
            problems.append("every check passes before any work is done")
        passing = sum(result.passed for result in pristine)
        say(f"    {passing} of {len(pristine)} pass before any work")

        solution = lab.folder / "solution.sh"
        solved_passes = False
        if not solution.exists():
            problems.append("solution.sh is missing")
        else:
            say("  solution.sh: every check must pass")
            start_container(lab, scratch)
            apply_script(scratch, solution)
            solved = run_checks(lab, scratch)
            for result in solved:
                if not result.passed:
                    problems.append(
                        f"after solution.sh, {result.id} fails: {result.detail}"
                    )
            if verbose:
                print_results(solved, show_detail=True, say=say)
            solved_passes = all(result.passed for result in solved)
            if lab.restart_trial:
                if solved_passes:
                    problems += restart_trial(lab, scratch, verbose, say)
                else:
                    say("  restart trial: not run, since the solution doesn't pass yet")

        wrongs = sorted(lab.folder.glob("wrong/*.sh"))
        named = {wrong: named_in(wrong.read_text(encoding="utf-8")) for wrong in wrongs}
        if solved_passes:
            problems += named_checks_stand_alone(lab, scratch, solution, named, say)

        for wrong in wrongs:
            if named[wrong] is not None:
                problems += named_wrong_fix(lab, scratch, wrong, named[wrong], say)
                continue
            say(f"  {wrong.name}: at least one check must fail")
            start_container(lab, scratch)
            apply_script(scratch, wrong)
            wrong_results = run_checks(lab, scratch)
            failing = [result.id for result in wrong_results if not result.passed]
            if not failing:
                problems.append(f"wrong/{wrong.name} passes every check")
                # What each check saw, so a run on another machine (CI)
                # shows why: the checks' own output is the evidence.
                say("    it passes every check; what each one printed:")
                for result in wrong_results:
                    say(f"      {result.id}: {result.output or '(nothing)'}")
            else:
                say(f"    fails {', '.join(failing)}")
    finally:
        remove_container(scratch)
    return ContractReport(lab.name, problems)


def first_line(text: str) -> str:
    """The first line of an error's message, or nothing."""
    return text.splitlines()[0] if text else ""


def test_quietly(topic_id: str, exercise_id: str) -> ContractReport:
    """One lab's contract run with its output kept, for running several at once.

    A machine problem (Docker down, an image that won't build) becomes a
    problem of that lab rather than ending the whole run.
    """
    log: list[str] = []
    started = time.monotonic()
    try:
        report = test_lab(load_lab(topic_id, exercise_id), say=log.append)
    except LabError as error:
        report = ContractReport(f"{topic_id}/{exercise_id}", [f"labcheck: {error}"])
    except subprocess.TimeoutExpired as error:
        # A script that ran past its limit beside three other labs; alone it
        # may not. A script that truly hangs times out again on the retry.
        report = ContractReport(
            f"{topic_id}/{exercise_id}",
            [f"labcheck: timed out: {first_line(str(error))}"],
        )
    except Exception as error:  # noqa: BLE001 - one lab's broken file mustn't end the run
        report = ContractReport(
            f"{topic_id}/{exercise_id}",
            [f"{type(error).__name__}: {first_line(str(error))}"],
        )
    report.log = log
    report.seconds = time.monotonic() - started
    return report


def first_of_each_topic(targets: list[tuple[str, str]]) -> list[tuple[str, str]]:
    """The first lab of every topic, in order: one build each warms the layer
    the topic's labs share."""
    seen: set[str] = set()
    firsts: list[tuple[str, str]] = []
    for topic, exercise in targets:
        if topic not in seen:
            seen.add(topic)
            firsts.append((topic, exercise))
    return firsts


def warm_images(
    targets: list[tuple[str, str]], say: Callable[[str], None] = print
) -> None:
    """Builds the first lab of each topic, one at a time, before a parallel
    run. A topic's labs share their heavy first layer, so after one build
    the rest come from the cache; built four at once from cold, they each
    install the same packages and can run past the build timeout."""
    for topic, exercise in first_of_each_topic(targets):
        say(f"warming {topic} with {exercise}...")
        try:
            build_image(load_lab(topic, exercise))
        except Exception as error:  # noqa: BLE001 - the parallel run reports it
            detail = str(error).splitlines()[0] if str(error) else ""
            say(f"  {type(error).__name__}: {detail}")


# How long each lab's contract took in CI, in seconds ("topic/exercise":
# seconds), for splitting the run evenly. `labcheck test` prints each lab's
# time; the file is written from a full CI run's logs (see its "how" key)
# and needs no care: a lab it doesn't list weighs the middle of the others.
LAB_SECONDS = ROOT / "tools" / "lab-seconds.json"


def lab_seconds(path: Path = LAB_SECONDS) -> dict[str, float]:
    """The recorded contract times, or none if there's no file yet."""
    if not path.is_file():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    return {lab: float(seconds) for lab, seconds in data.get("seconds", {}).items()}


def weigher(known: dict[str, float]) -> Callable[[str, str], float]:
    """A lab's weight: its recorded time, or the middle of the recorded
    times for a lab with none (a new lab), or 1 when nothing is recorded."""
    times = sorted(known.values())
    middle = times[len(times) // 2] if times else 1.0
    return lambda topic, exercise: known.get(f"{topic}/{exercise}", middle)


def shard_of(
    targets: list[tuple[str, str]],
    shard: str,
    weight: Callable[[str, str], float] | None = None,
) -> list[tuple[str, str]]:
    """The labs one of N CI machines tests, for `--shard I/N`, slowest
    first. A topic's labs stay together on one machine, and each topic goes,
    slowest first (its labs' times added up, by `weight`: the recorded times
    in tools/lab-seconds.json unless given), to the machine with the least
    work so far; each machine then starts its slowest labs first, so none is
    left to run alone at the end. Whole topics dealt out in turn, as before,
    left one slow topic holding its share up: on 2026-11-12 (#262) the eight
    shares took from 8 to 24 minutes.

    Keeping a topic whole builds the layers its labs share on one machine
    only; spreading its labs out balanced the work hardly better. Every
    machine works the split out alike from the same checkout, so each lab is
    tested exactly once."""
    if weight is None:
        weight = weigher(lab_seconds())
    try:
        index_text, count_text = shard.split("/", 1)
        index, count = int(index_text), int(count_text)
    except ValueError:
        raise LabError(f"--shard wants I/N, like 0/4, not {shard!r}") from None
    if count < 1 or not 0 <= index < count:
        raise LabError(f"--shard {shard} is out of range: I runs from 0 to N-1")
    weights = {target: weight(*target) for target in targets}
    topic_time: dict[str, float] = {}
    for (topic, _), seconds in weights.items():
        topic_time[topic] = topic_time.get(topic, 0.0) + seconds
    loads = [0.0] * count
    machine_of: dict[str, int] = {}
    for topic in sorted(topic_time, key=lambda t: (-topic_time[t], t)):
        lightest = min(range(count), key=lambda m: (loads[m], m))
        loads[lightest] += topic_time[topic]
        machine_of[topic] = lightest
    mine = [target for target in targets if machine_of[target[0]] == index]
    return sorted(mine, key=lambda t: (-weights[t], t))


def cmd_test(args: argparse.Namespace) -> int:
    if args.shard and not args.all:
        raise LabError("--shard goes with --all")
    if args.all:
        if os.environ.get("GITHUB_ACTIONS") and str(args.shard).startswith("0/"):
            spike_probe()
        targets = find_labs()
        if args.shard:
            targets = shard_of(targets, args.shard)
            topics = sorted({topic for topic, _ in targets})
            print(f"shard {args.shard}: {len(targets)} labs in {', '.join(topics)}\n")
    elif args.topic and args.exercise:
        targets = [(args.topic, args.exercise)]
    else:
        raise LabError("test needs a topic and an exercise, or --all")
    jobs = max(1, args.jobs)
    if jobs == 1:
        reports = []
        for topic, exercise in targets:
            started = time.monotonic()
            report = test_lab(load_lab(topic, exercise))
            report.seconds = time.monotonic() - started
            reports.append(report)
    else:
        # Docker runs the containers side by side; each lab's output is
        # printed whole when it finishes, so the runs don't interleave.
        warm_images(targets)
        reports = []
        with ThreadPoolExecutor(max_workers=jobs) as pool:
            for report in pool.map(lambda t: test_quietly(*t), targets):
                print("\n".join(report.log))
                reports.append(report)
        # A lab the checker gave up on in the crowd (a boot that didn't
        # finish while every other lab's containers were booting too) gets
        # one more run, alone. A contract failure is never retried.
        for index, report in enumerate(reports):
            if not report.gave_up:
                continue
            print(f"\nretrying {report.lab} on its own: {report.problems[0]}")
            topic, exercise = report.lab.split("/", 1)
            retried = test_quietly(topic, exercise)
            retried.retried = True
            print("\n".join(retried.log))
            reports[index] = retried
    broken = [report for report in reports if not report.ok]
    print()
    for report in reports:
        status = "ok" if report.ok else "BROKEN"
        if report.retried:
            status += " (on its own, after the checker gave up in the crowd)"
        print(f"{status:6} {report.lab} ({report.seconds:.0f} s)")
        for problem in report.problems:
            print(f"       - {problem}")
    print(f"\n{len(reports) - len(broken)} of {len(reports)} labs keep their contract.")
    return 0 if not broken else 1


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("list", help="name every lab").set_defaults(run=cmd_list)
    sub.add_parser(
        "status", help="list the lab containers this tool started"
    ).set_defaults(run=cmd_status)
    for name, run, text in (
        ("start", cmd_start, "start a lab, or carry on with it: the work is kept"),
        ("shell", cmd_shell, "open a shell in a running lab, as the learner"),
        ("check", cmd_check, "run a lab's checks and print the result to paste"),
    ):
        one = sub.add_parser(name, help=text)
        one.add_argument("topic")
        one.add_argument("exercise")
        if name == "start":
            one.add_argument(
                "--fresh",
                action="store_true",
                help="begin again: remove the lab's container and the work in it",
            )
        if name == "check":
            one.add_argument("--json", help="also save the result to this file")
        one.set_defaults(run=run)
    stop = sub.add_parser(
        "stop", help="remove a lab's container and the work in it, or --all of them"
    )
    stop.add_argument("topic", nargs="?")
    stop.add_argument("exercise", nargs="?")
    stop.add_argument(
        "--all", action="store_true", help="every lab that `start` started"
    )
    stop.add_argument(
        "--tests",
        action="store_true",
        help="with --all: also what an interrupted `test` run left behind",
    )
    stop.set_defaults(run=cmd_stop)
    test = sub.add_parser(
        "test",
        help="prove a lab's contract (authors and CI)",
        description=(
            "Prove a lab's contract: the pristine container must not pass every "
            "check, solution.sh must pass every check, and each wrong/*.sh must "
            "fail at least one. A lab with lab: { restart_trial: true } in its "
            "exercise.yaml also gets the restart trial: once the solution "
            "passes, the container is restarted (docker restart, then the wait "
            "for its boot) and every check must pass again."
        ),
    )
    test.add_argument("topic", nargs="?")
    test.add_argument("exercise", nargs="?")
    test.add_argument("--all", action="store_true", help="every lab in content/")
    test.add_argument(
        "--jobs",
        type=int,
        default=1,
        help="how many labs to test at once (CI uses 4)",
    )
    test.add_argument(
        "--shard",
        help="with --all: this machine's share of the topics, as I/N (CI: 0/8 to 7/8)",
    )
    test.set_defaults(run=cmd_test)

    args = parser.parse_args(argv)
    try:
        return args.run(args)
    except LabError as error:
        print(f"labcheck: {error}", file=sys.stderr)
        return 2
    except subprocess.TimeoutExpired as error:
        # Docker took longer than this tool waits for it. Say so, rather
        # than end in a page of Python's own error report.
        print(
            f"labcheck: Docker didn't answer within {error.timeout:g} seconds. "
            "The computer may be busy, or Docker Desktop still starting. "
            "Wait a moment and run the same command again.",
            file=sys.stderr,
        )
        return 2
    except KeyboardInterrupt:
        print("\nlabcheck: stopped, because Ctrl+C was pressed.", file=sys.stderr)
        return 130


if __name__ == "__main__":
    sys.exit(main())
