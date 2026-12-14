# fails: switch-soon-enough
# Fast checks, but only of the TCP connection: a hung server still accepts one, so it is never taken out.
on lb sed -i -e 's/^    default-server .*/    default-server inter 1s fall 2 rise 2/' -e 's/^    option httpchk GET \/livez$/    timeout check 1s/' -e '/^    http-check expect/d' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@lb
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
