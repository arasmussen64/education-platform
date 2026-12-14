# fails: in-a-hiccup
# Orders are never resent (the edge stops retrying a POST, nginx drops
# non_idempotent) and /ready is fixed, but every lookup is still tried up
# to 4 times at the edge and twice at nginx.
on edge sed -i 's/^    balance roundrobin/    balance roundrobin\n    http-request disable-l7-retry if METH_POST/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@edge
for m in api1 api2; do
  on $m sed -i 's/proxy_next_upstream error timeout non_idempotent;/proxy_next_upstream error timeout;/' /etc/nginx/nginx.conf
  on $m sed -i '/location = \/ready {/,/}/c\        location = /ready { return 200 "ready\\n"; }' /etc/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
