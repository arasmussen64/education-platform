# fails: one-bad-check-forgiven
# Fast by being hair-trigger: one failed check takes the active server out.
on lb sed -i -e 's/^    default-server .*/    default-server inter 1s fall 1 rise 2/' -e 's/^    option httpchk GET \/livez$/&\n    timeout check 1s/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@lb
cat > ~/budget.av <<'BUDGET'
part lb 99.99
part app1 99.9
part app2 99.9
part db 99.99
failover pair 99.9976 app1 app2 365 2
series booking 99.9776 lb pair db
whole booking
downtime 117.8 year
first lb
BUDGET
