# fails: standby-ready
# Everything else fixed, but app2's server line still has no health check.
sudo systemctl enable --now shop-app@app2
on lb sed -i -e 's/^    default-server .*/    default-server inter 2s fall 2 rise 2/' -e 's/^    option httpchk GET \/livez$/&\n    timeout check 1s/' /etc/haproxy/haproxy.cfg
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
