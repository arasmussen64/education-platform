# fails: standby-ready
# Everything else fixed, but the standby is only started, not enabled: gone again at the next boot.
sudo systemctl start shop-app@app2
on lb sed -i -e 's/^    default-server .*/    default-server inter 2s fall 2 rise 2/' -e 's/^    option httpchk GET \/livez$/&\n    timeout check 1s/' -e 's/^\(    server app2 [^ ]*\) backup$/\1 check backup/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@lb
cat > ~/budget.av <<'BUDGET'
part lb 99.99
part app1 99.9
part app2 99.9
part store 99.95
failover pair 99.9942 app1 app2 300 6
series page 99.9342 lb pair store
whole page
downtime 345.8 year
first store
BUDGET
