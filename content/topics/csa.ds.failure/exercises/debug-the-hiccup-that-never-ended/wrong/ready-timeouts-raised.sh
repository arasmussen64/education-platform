# fails: in-a-hiccup
# The edge's and nginx's retries fixed, and the deep /ready left asking the
# stock service, only given longer to answer (30 s at nginx and at the
# edge's check): a slow stock service passes it, but a stock service that
# is down still takes both API machines out at once.
on edge sed -i 's/^    retry-on all-retryable-errors/    retry-on conn-failure\n    timeout check 30s/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@edge
for m in api1 api2; do
  on $m sed -i 's/proxy_next_upstream error timeout non_idempotent;/proxy_next_upstream error timeout;/; s/proxy_next_upstream_tries 2;/proxy_next_upstream_tries 1;/; s/proxy_read_timeout 1s;/proxy_read_timeout 30s;/' /etc/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
