# fails: budget-switch-is-real
# The settings are right, but the budget counts the pair as if switching cost nothing.
on lb sed -i -e 's/^    default-server .*/    default-server inter 1s fall 2 rise 2/' -e 's/^    option httpchk GET \/livez$/&\n    timeout check 1s/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@lb
cat > ~/budget.av <<'BUDGET'
part lb 99.99
part app1 99.9
part app2 99.9
part db 99.99
parallel pair 99.9999 app1 app2
series booking 99.9799 lb pair db
whole booking
downtime 105.6 year
first lb
BUDGET
