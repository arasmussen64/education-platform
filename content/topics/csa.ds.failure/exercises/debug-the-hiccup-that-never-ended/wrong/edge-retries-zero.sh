# fails: one-api-down
# The edge never retries anything, not even a connection that never reached
# an API machine; nginx and /ready fixed.
on edge sed -i 's/^    retries 3/    retries 0/; /retry-on/d' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@edge
for m in api1 api2; do
  on $m sed -i 's/proxy_next_upstream error timeout non_idempotent;/proxy_next_upstream error timeout;/; s/proxy_next_upstream_tries 2;/proxy_next_upstream_tries 1;/' /etc/nginx/nginx.conf
  on $m sed -i '/location = \/ready {/,/}/c\        location = /ready { return 200 "ready\\n"; }' /etc/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
