# fails: drill-passes
# The standby running and checked, but the slow checks left as they were, and an honest budget for them.
sudo systemctl enable --now shop-app@app2
on lb sed -i -e 's/^\(    server app2 [^ ]*\) backup$/\1 check backup/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@lb
cat > ~/budget.av <<'BUDGET'
part lb 99.99
part app1 99.9
part app2 99.9
part store 99.95
failover pair 99.9428 app1 app2 300 60
series page 99.8829 lb pair store
whole page
downtime 615.7 year
first store
BUDGET
