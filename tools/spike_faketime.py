"""SPIKE ONLY (spike/faketime-runner, never merged): on CI, share 0 runs
spike_faketime.sh inside a booted net-base lab and prints what it saw; the
other shares do nothing."""

from __future__ import annotations

import subprocess
from pathlib import Path

import labcheck

HERE = Path(__file__).resolve().parent


def run(shard: str) -> int:
    if not shard.startswith("0/"):
        print("spike: only share 0 runs")
        return 0
    for host in (
        "uname -a",
        "cat /proc/sys/fs/protected_regular",
        "docker info --format '{{.Driver}} {{.ServerVersion}} {{json .DriverStatus}}'",
        "grep -m1 '^flags' /proc/cpuinfo",
        "sudo aa-status --summary 2>&1 | head -5",
    ):
        done = subprocess.run(host, shell=True, capture_output=True, text=True)
        print(f"host$ {host}\n{done.stdout}{done.stderr}")
    lab = labcheck.load_lab("csa.net.cidr", "example-carve-a-network")
    labcheck.build_image(lab)
    name = "spike-faketime"
    labcheck.start_container(lab, name)
    try:
        labcheck.docker("cp", str(HERE / "spike_faketime.sh"), f"{name}:/root/spike.sh")
        done = labcheck.docker(
            "exec", name, "bash", "/root/spike.sh", timeout=900, check=False
        )
        print(done.stdout)
        print(done.stderr)
    finally:
        labcheck.remove_container(name)
    for host in (
        "sudo aa-status 2>&1 | head -12",
        "sudo aa-status 2>&1 | grep -E 'hostname|chrony|domainname|unshare|apache|java|postgres|psql|valkey|nginx|named|unbound|haproxy|frr|charon|tcpdump|dnsmasq|curl|python|sh$' ",
        "ls /etc/apparmor.d | head -200 | tr '\\n' ' '",
        "sudo dmesg | grep -i 'apparmor=\"DENIED\"' | sed -E 's/.*(operation=\\S+).*(profile=\\S+).*(name=\\S+).*(comm=\\S+).*/\\1 \\2 \\3 \\4/' | sort | uniq -c | sort -rn | head -40",
    ):
        done = subprocess.run(host, shell=True, capture_output=True, text=True)
        print(f"host$ {host}\n{done.stdout}{done.stderr}")
    return 1
