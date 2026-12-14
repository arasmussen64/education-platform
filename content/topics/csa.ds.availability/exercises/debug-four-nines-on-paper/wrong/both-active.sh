# fails: app1-keeps-the-traffic
# No standby: both servers in rotation, written up as a pair whose switch costs nothing.
sudo systemctl enable --now shop-app@app2
on lb sed -i -e 's/^    default-server .*/    default-server inter 2s fall 2 rise 2/' -e 's/^    option httpchk GET \/livez$/&\n    timeout check 1s/' -e 's/^\(    server app2 [^ ]*\) backup$/\1 check/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@lb
cat > ~/budget.av <<'BUDGET'
part lb 99.99
part app1 99.9
part app2 99.9
part store 99.95
parallel pair 99.9999 app1 app2
series page 99.9399 lb pair store
whole page
downtime 315.7 year
first store
BUDGET
