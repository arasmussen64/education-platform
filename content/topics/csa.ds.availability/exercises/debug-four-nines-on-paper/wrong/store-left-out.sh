# fails: budget-is-this-system
# The system fixed and the switch written as it is, but the parcel store still left out of the budget.
sudo systemctl enable --now shop-app@app2
on lb sed -i -e 's/^    default-server .*/    default-server inter 2s fall 2 rise 2/' -e 's/^    option httpchk GET \/livez$/&\n    timeout check 1s/' -e 's/^\(    server app2 [^ ]*\) backup$/\1 check backup/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@lb
cat > ~/budget.av <<'BUDGET'
part lb 99.99
part app1 99.9
part app2 99.9
failover pair 99.9942 app1 app2 300 6
series page 99.9842 lb pair
whole page
downtime 83.1 year
first lb
BUDGET
