#!/bin/bash
# SPIKE ONLY (spike/faketime-runner, never merged): why the loader refuses
# faketime-noshm.so inside a clocked machine on GitHub's runner.
# Runs as root inside a booted net-base lab container (h1 is a machine).
set -u
N=/usr/local/lib/netlab/faketime-noshm.so
F=/usr/lib/x86_64-linux-gnu/faketime/libfaketime.so.1
onr() { NETLAB_REAL_CLOCK=1 on "$@"; }
s() { echo; echo "### $*"; }
s "container facts"
uname -a; dpkg -l libc6 | tail -1; sha256sum $N; ls -ld /usr/local/lib/netlab $N
grep -m1 -o -w -E 'avx2|avx512f|shstk|ibt|user_shstk' /proc/cpuinfo | sort -u | tr '\n' ' '; echo
grep -m1 '^flags' /proc/cpuinfo | tr ' ' '\n' | grep -E 'shstk|ibt|x86_64|avx512' | tr '\n' ' '; echo
cat /proc/self/status | grep -E 'Cap|Seccomp|NoNewPrivs|x86_Thread|Shstk'
mount | grep -E ' / | /usr' | head
cat /proc/sys/fs/protected_regular 2>/dev/null
s "container ns: pair"
LD_PRELOAD="$N $F" /bin/true; echo "rc=$?"
s "install strace"
(apt-get update -qq && apt-get install -y -qq strace) > /dev/null 2>&1; which strace
s "set h1's clock"
echo "-5" > /etc/netns/h1/faketimerc
s "on h1 date"
on h1 date 2>&1; echo "rc=$?"
s "on h1: LD_PRELOAD bytes"
on h1 sh -c 'printf %s "$LD_PRELOAD" | od -c | head -5' 2>&1
s "on h1: read the file"
on h1 sha256sum $N 2>&1
on h1 sh -c "cat /proc/self/status | grep -E 'Cap|Seccomp|NoNewPrivs|x86_Thread|Shstk'; cat /proc/self/attr/current; echo; readlink /proc/self/ns/mnt" 2>&1
s "on h1: strace the loader (pair)"
on h1 strace -f -e trace=openat,open,mmap,arch_prctl,read -o /tmp/st.txt /bin/true 2>&1; grep -E "noshm|faketime|arch_prctl|ENOENT|EACCES|EPERM" /tmp/st.txt | head -40
s "on h1: LD_DEBUG=all /bin/true (first 80 lines with noshm)"
on h1 env LD_DEBUG=all /bin/true > /tmp/ld.txt 2>&1; grep -n -i -B3 -A3 "noshm" /tmp/ld.txt | head -80; wc -l /tmp/ld.txt
s "ip netns exec h1 alone, noshm only, pair, libfaketime only"
ip netns exec h1 env LD_PRELOAD="$N" /bin/true; echo "rc=$?"
ip netns exec h1 env LD_PRELOAD="$N $F" FAKETIME=-5 /bin/true; echo "rc=$?"
ip netns exec h1 env LD_PRELOAD="$F" FAKETIME=-5 date; echo "rc=$?"
s "unshare -m alone (no netns), pair"
unshare -m env LD_PRELOAD="$N $F" FAKETIME=-5 /bin/true; echo "rc=$?"
s "container ns with FAKETIME set, pair"
env LD_PRELOAD="$N $F" FAKETIME=-5 /bin/true; echo "rc=$?"
env LD_PRELOAD="$N $F" FAKETIME_TIMESTAMP_FILE=/etc/netns/h1/faketimerc FAKETIME_CACHE_DURATION=1 DONT_FAKE_MONOTONIC=1 FAKETIME_DONT_FAKE_MONOTONIC=1 /bin/true; echo "rc=$?"
s "container ns, faketimerc over /etc/faketimerc via bind in unshare -m"
unshare -m sh -c "mount --bind /etc/netns/h1/faketimerc /etc/faketimerc && LD_PRELOAD='$N $F' /bin/true; echo rc=\$?"
s "container ns, strace pair with /etc/faketimerc bound"
unshare -m sh -c "mount --bind /etc/netns/h1/faketimerc /etc/faketimerc && LD_PRELOAD='$N $F' strace -f -e trace=openat,open -o /tmp/st2.txt /bin/true"; grep -E "noshm|faketime" /tmp/st2.txt | head
s "copies elsewhere"
cp $N /usr/lib/x86_64-linux-gnu/noshm-copy.so; cp $N /tmp/noshm-copy.so
onr h1 env LD_PRELOAD="/usr/lib/x86_64-linux-gnu/noshm-copy.so $F" /bin/true; echo "rc=$?"
onr h1 env LD_PRELOAD="/tmp/noshm-copy.so $F" /bin/true; echo "rc=$?"
onr h1 env LD_PRELOAD="$F $N" /bin/true; echo "rc reversed=$?"
onr h1 env LD_PRELOAD="$N" /bin/true; echo "rc noshm alone=$?"
s "onr pair (real-clock entry, own preload)"
onr h1 env LD_PRELOAD="$N $F" FAKETIME=-5 /bin/true; echo "rc=$?"
s "daemon-timestamps"
onr h1 env LD_PRELOAD="/usr/local/lib/netlab/daemon-timestamps.so $F" /bin/true; echo "rc=$?"
s "done"
