# The arithmetic first. The balancer and the database are each up 99.99%,
# so the pair must reach 99.97% / (99.99% x 99.99%) = 99.989997%. Its two
# servers are both down 0.001 x 0.001 of the time, which leaves
# 0.00009903 of a year, 3,123 seconds, for 365 switches: at most 8.55
# seconds a switch. The seeded settings (checks every 2 s, out after 3
# failures, each check waiting inter, 2 s, for an answer) take up to
# 3 x (2 + 2) = 12 s to notice a hung server: too slow.
# These: a check every second, each given 1 second to answer, out after 2
# failures in a row: at most 2 x (1 + 1) = 4 s. Two failures, not one, so
# one bad check never switches.
on lb sed -i -e 's/^    default-server .*/    default-server inter 1s fall 2 rise 2/' -e 's/^    option httpchk GET \/livez$/&\n    timeout check 1s/' /etc/haproxy/haproxy.cfg
on lb haproxy -c -f /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@lb
# The budget, with the switch at its longest, 4 seconds. "cat > FILE
# <<'EOF'" writes every line up to EOF into the file. The pair is a
# failover line: 99.9% each, 365 switches of 4 s. The balancer and the
# database are the parts whose failures cost the most (a tie); app1 has a
# standby, so making it perfect gains little.
cat > ~/budget.av <<'EOF'
part lb 99.99
part app1 99.9
part app2 99.9
part db 99.99
failover pair 99.9953 app1 app2 365 4
series booking 99.9753 lb pair db
whole booking
downtime 130.0 year
first lb
EOF
av-check sums ~/budget.av
av-check first ~/budget.av
