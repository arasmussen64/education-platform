# Fault 1: the standby's program isn't running, and wasn't set to start at
# boot. "enable --now" does both.
sudo systemctl enable --now shop-app@app2
# Fault 2: app2's server line has no "check", so HAProxy never looked at it
# and showed it as "no check": it sent a hung app1's traffic to a dead
# standby. Fault 3: checks every 10 s, each waiting 10 s, out after 3
# failures: up to 3 x (10 + 10) = 60 s to notice a hung app1. The contract
# leaves 10.4 s a switch (below), so: a check every 2 s, each given 1 s, out
# after 2 failures in a row, at most 2 x (2 + 1) = 6 s; two failures, so one
# bad check never switches.
on lb sed -i -e 's/^    default-server .*/    default-server inter 2s fall 2 rise 2/' -e 's/^    option httpchk GET \/livez$/&\n    timeout check 1s/' -e 's/^\(    server app2 [^ ]*\) backup$/\1 check backup/' /etc/haproxy/haproxy.cfg
on lb haproxy -c -f /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@lb
# Faults 4 and 5, in the budget: the pair switches, so it is a failover
# line with 300 switches of 6 s, not a parallel one; and the parcel store,
# which both servers need, is in series with everything (a single point of
# failure). The store's gap is now the biggest share of the downtime, so it
# is the part to replace first. "cat > FILE <<'EOF'" writes every line up
# to EOF into the file.
cat > ~/budget.av <<'EOF'
part lb 99.99
part app1 99.9
part app2 99.9
part store 99.95
failover pair 99.9942 app1 app2 300 6
series page 99.9342 lb pair store
whole page
downtime 345.8 year
first store
EOF
av-check sums ~/budget.av
av-check first ~/budget.av
