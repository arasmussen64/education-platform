# fails: app1-keeps-the-traffic
# Fast by being hair-trigger: one failed check takes the active server out.
sudo systemctl enable --now shop-app@app2
on lb sed -i -e 's/^    default-server .*/    default-server inter 2s fall 1 rise 2/' -e 's/^    option httpchk GET \/livez$/&\n    timeout check 1s/' -e 's/^\(    server app2 [^ ]*\) backup$/\1 check backup/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@lb
cat > ~/budget.av <<'BUDGET'
part lb 99.99
part app1 99.9
part app2 99.9
part store 99.95
failover pair 99.9971 app1 app2 300 3
series page 99.9371 lb pair store
whole page
downtime 330.8 year
first store
BUDGET
