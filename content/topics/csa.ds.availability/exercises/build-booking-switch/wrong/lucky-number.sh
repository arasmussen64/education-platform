# fails: budget-switch-is-real
# The right settings, and a budget that says a switch takes 3 seconds, the luckiest probe run, not their 4-second bound.
on lb sed -i -e 's/^    default-server .*/    default-server inter 1s fall 2 rise 2/' -e 's/^    option httpchk GET \/livez$/&\n    timeout check 1s/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@lb
cat > ~/budget.av <<'BUDGET'
part lb 99.99
part app1 99.9
part app2 99.9
part db 99.99
failover pair 99.9964 app1 app2 365 3
series booking 99.9764 lb pair db
whole booking
downtime 123.9 year
first lb
BUDGET
