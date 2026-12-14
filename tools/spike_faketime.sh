#!/bin/bash
# SPIKE ONLY (spike/faketime-runner, never merged): why the loader refuses
# faketime-noshm.so inside a clocked machine on GitHub's runner.
# Runs as root inside a booted net-base lab container (r1, h1 are machines).
# Run 2 showed: EACCES on the .so, on /etc/faketimerc and on /dev/shm, only
# for hostname and domainname (lab-enter's), which suggests the runner
# host's AppArmor profiles attaching by path. Run 3: which programs are
# confined, does chrony follow, and do the candidate fixes work?
set -u
s() { echo; echo "### $*"; }
label() { cat "/proc/$1/attr/current" 2>&1; }
(apt-get update -qq && apt-get install -y -qq strace) > /dev/null 2>&1

s "labels of programs started in h1"
echo "-5" > /etc/netns/h1/faketimerc
on h1 sh -c 'sleep 3 & echo "sleep: $(cat /proc/$!/attr/current)"' 2>&1
on h1 sh -c '/usr/sbin/chronyd -x -d -f /dev/null > /dev/null 2>&1 & sleep 0.5; echo "chronyd: $(cat /proc/$!/attr/current)"; kill $!' 2>&1
cp /usr/bin/hostname /tmp/hn
on h1 sh -c 'strace -o /tmp/hn.txt -e trace=openat hostname > /dev/null; grep -E "noshm|faketimerc" /tmp/hn.txt' 2>&1

chrony_test() {
  echo "-5" > /etc/netns/h1/faketimerc
  mkdir -p /etc/netns/r1/chrony /etc/netns/h1/chrony
  printf 'local stratum 8\nallow 10.20.0.0/16\n' > /etc/netns/r1/chrony/chrony.conf
  printf 'server 10.20.1.1 iburst minpoll 0 maxpoll 1\ndriftfile /var/lib/chrony/drift\n' > /etc/netns/h1/chrony/chrony.conf
  systemctl start chrony@r1 chrony@h1
  sleep 1
  for u in r1 h1; do
    p=$(systemctl show -p MainPID --value chrony@$u)
    c=$(pgrep -P "$p" 2>/dev/null | head -1)
    echo "chrony@$u pid $p ($(label "$p")) exe $(readlink /proc/$p/exe)"
  done
  for i in 1 2 3 4 5 6 7 8; do
    sleep 5
    real=$(date +%s.%N); there=$(on h1 date +%s.%N 2>/dev/null)
    echo "t+$((i * 5))s faketimerc $(cat /etc/netns/h1/faketimerc) h1-minus-real $(awk -v a="$there" -v b="$real" 'BEGIN { printf "%.3f", a - b }') follow $(systemctl is-active clock-follow@h1)"
  done
  echo "tracking: $(NETLAB_REAL_CLOCK=1 on h1 chronyc -c tracking 2>&1)"
  journalctl -u chrony@h1 -u clock-follow@h1 -o cat --no-pager | tail -n 12
  systemctl stop chrony@r1 chrony@h1
}

s "chrony test as on main"
chrony_test
s "errors of on h1 date, as on main"
on h1 date > /dev/null

s "apply the candidate fixes"
python3 - << 'PY'
from pathlib import Path
p = Path("/usr/local/lib/netlab/lab-enter")
t = p.read_text()
old = """exec unshare --uts /bin/sh -c 'hostname "$0" && domainname "(none)" && exec "$@"' "$m" "$@\""""
new = """exec unshare --uts /bin/sh -c 'echo "$0" > /proc/sys/kernel/hostname && echo "(none)" > /proc/sys/kernel/domainname && exec "$@"' "$m" "$@\""""
assert old in t, "lab-enter line not found"
p.write_text(t.replace(old, new))
c = Path("/usr/local/lib/netlab/chronyd-machine")
t = c.read_text()
assert "exec /usr/sbin/chronyd " in t
c.write_text(t.replace("exec /usr/sbin/chronyd ", "exec /usr/local/lib/netlab/chronyd "))
PY
ln /usr/sbin/chronyd /usr/local/lib/netlab/chronyd
s "errors of on h1 date, uname -n, domainname, with the fixes"
on h1 date; on h1 uname -n; on h1 cat /proc/sys/kernel/domainname
s "chrony test with the fixes"
chrony_test
s "done"
