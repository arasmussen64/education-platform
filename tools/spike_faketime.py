"""SPIKE ONLY (spike/faketime-runner, never merged): on CI, each of the first
four shares proves one lab with fix/net-faketime-preload merged in; share 3
also runs spike_faketime.sh in a net-base lab. The other shares do nothing."""

from __future__ import annotations

from pathlib import Path

import labcheck

HERE = Path(__file__).resolve().parent

LABS = {
    "0": ("csa.ds.base-probes", "debug-probe-time"),
    "1": ("csa.sec.federation", "example-trace-a-sign-in"),
    "2": ("csa.m4.checkpoint", "debug-the-staff-sign-in"),
    "3": ("csa.net.cidr", "example-carve-a-network"),
}


def run(shard: str) -> int:
    index = shard.split("/", 1)[0]
    if index not in LABS:
        print("spike: this share runs nothing")
        return 0
    lab = labcheck.load_lab(*LABS[index])
    report = labcheck.test_lab(lab)
    print(f"\nspike contract of {lab.name}: {report.problems or 'kept'}")
    if index == "3":
        name = "spike-faketime"
        labcheck.start_container(lab, name)
        try:
            labcheck.docker(
                "cp", str(HERE / "spike_faketime.sh"), f"{name}:/root/spike.sh"
            )
            done = labcheck.docker(
                "exec", name, "bash", "/root/spike.sh", timeout=900, check=False
            )
            print(done.stdout)
            print(done.stderr)
        finally:
            labcheck.remove_container(name)
    return 1 if report.problems else 0
