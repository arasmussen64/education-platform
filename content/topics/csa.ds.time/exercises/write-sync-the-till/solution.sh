#!/bin/bash
# The reference fix. "on till tee FILE <<'EOF2'" writes the lines up to the
# line EOF2 into FILE, on till.
on till tee /etc/chrony/chrony.conf > /dev/null <<'EOF2'
# Time sync for till: the shop's four time servers, so one can be outvoted.
server time1.shop.test iburst minpoll 0 maxpoll 1
server time2.shop.test iburst minpoll 0 maxpoll 1
server time3.shop.test iburst minpoll 0 maxpoll 1
server time4.shop.test iburst minpoll 0 maxpoll 1
driftfile /var/lib/chrony/drift
EOF2
sudo systemctl enable --now chrony@till
# Give chrony a few seconds to agree with the servers and the lab's helper
# to step the clock, then wait until tracking says Normal again and its
# Root dispersion (field 12) has settled under 3 ms: just after the step it
# is far larger. By hand: run "on till chronyc tracking" until it does.
sleep 10
until on till chronyc -c tracking 2> /dev/null | awk -F, '$14 == "Normal" && $12 < 0.003 { ok = 1 } END { exit !ok }'; do sleep 1; done
# The bound: |system time| + root dispersion + root delay / 2. By hand, from
# the three lines "on till chronyc tracking" prints; the awk line does the
# same sum from chronyc's comma-separated form (fields 5, 12 and 11), in
# milliseconds.
on till chronyc tracking
on till chronyc -c tracking | awk -F, '{ s = $5 < 0 ? -$5 : $5; printf "%.1f\n", (s + $12 + $11 / 2) * 1000 }' > ~/till/bound.txt
cat ~/till/bound.txt
