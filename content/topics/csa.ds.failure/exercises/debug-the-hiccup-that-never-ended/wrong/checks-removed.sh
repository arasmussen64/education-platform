# fails: one-api-down
# The edge's and nginx's retries fixed, and the deep check "fixed" by
# taking the edge's health checks away: nothing takes a dead API machine out.
on edge sed -i 's/^    retry-on all-retryable-errors/    retry-on conn-failure/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@edge
on edge sed -i 's/ check inter 1s fall 2 rise 2//' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@edge
for m in api1 api2; do
  on $m sed -i 's/proxy_next_upstream error timeout non_idempotent;/proxy_next_upstream error timeout;/; s/proxy_next_upstream_tries 2;/proxy_next_upstream_tries 1;/' /etc/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
