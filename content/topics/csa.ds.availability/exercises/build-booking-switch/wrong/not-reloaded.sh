# fails: balancer-runs-its-file
# The file is right and the budget is right for it, but HAProxy was never reloaded.
on lb sed -i -e 's/^    default-server .*/    default-server inter 1s fall 2 rise 2/' -e 's/^    option httpchk GET \/livez$/&\n    timeout check 1s/' /etc/haproxy/haproxy.cfg
cat > ~/budget.av <<'BUDGET'
part lb 99.99
part app1 99.9
part app2 99.9
part db 99.99
failover pair 99.9953 app1 app2 365 4
series booking 99.9753 lb pair db
whole booking
downtime 130.0 year
first lb
BUDGET
