#!/bin/bash
# SPIKE ONLY (spike/faketime-runner, never merged): why the loader refuses
# faketime-noshm.so inside a clocked machine on GitHub's runner.
# Runs as root inside a booted net-base lab container (h1 is a machine).
# Run 1 showed: two refusals per command, from the processes before the
# command itself (the command loads the pair fine). Which two, and why?
set -u
N=/usr/local/lib/netlab/faketime-noshm.so
s() { echo; echo "### $*"; }
(apt-get update -qq && apt-get install -y -qq strace binutils) > /dev/null 2>&1
s "the machine's clock files"
ls -la /etc/netns/ /etc/netns/h1 2>&1
echo "-5" > /etc/netns/h1/faketimerc
on h1 cat /etc/faketimerc; date +%T; on h1 date +%T
s "strace the whole chain of on h1 /bin/true"
strace -f -s 200 -e trace=execve,openat,open,read,mmap,arch_prctl,prctl,unshare,write,close -o /tmp/all.txt on h1 /bin/true
grep -E 'execve\(|noshm|arch_prctl|ARCH_SHSTK|EACCES|EPERM|ENOENT.*\.so|write\(2' /tmp/all.txt | grep -v 'ENOENT.*(null)' | head -120
s "each pid that opened noshm: the lines after its open"
for p in $(grep noshm /tmp/all.txt | awk '{print $1}' | sort -u); do
  echo "--- pid $p"; grep "^$p " /tmp/all.txt | grep -A6 noshm | head -14
done
s "shadow stack markings"
for f in /usr/bin/unshare /bin/sh /usr/bin/dash /bin/hostname /bin/domainname /bin/true /usr/bin/date /usr/bin/env /bin/bash $N /usr/lib/x86_64-linux-gnu/faketime/libfaketime.so.1 /usr/local/lib/netlab/daemon-timestamps.so /lib/x86_64-linux-gnu/libc.so.6 /usr/lib/x86_64-linux-gnu/libm.so.6; do
  printf '%s: ' "$(readlink -f $f)"; readelf -n "$(readlink -f $f)" 2>/dev/null | grep -o 'x86 feature.*' || echo "(no x86 feature note)"
done
s "glibc tunables"
for t in "" glibc.cpu.x86_shstk=off glibc.cpu.x86_shstk=permissive glibc.cpu.hwcaps=-SHSTK,-IBT; do
  echo "GLIBC_TUNABLES=$t:"; GLIBC_TUNABLES=$t on h1 /bin/true 2>&1 | sed 's/^/  /'
done
s "done"
