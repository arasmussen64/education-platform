# fails: front-page-stays
#!/bin/bash
# Retries in one place (the shoppers' apps) with a budget and jittered
# backoff; the proxies retry only connections that never reached a server;
# nginx admits at most four lookups at a time per API machine.
set -e
sudo sed -i 's/^MAX_ATTEMPTS=.*/MAX_ATTEMPTS=3/; s/^BACKOFF_MS=.*/BACKOFF_MS=100/; s/^BACKOFF_CAP_MS=.*/BACKOFF_CAP_MS=1000/; s/^JITTER=.*/JITTER=full/; s/^RETRY_BUDGET=.*/RETRY_BUDGET=10/' /etc/netns/office/shop/shoppers.conf
sudo sed -i 's/^    retries 3/    retries 2/; s/^    retry-on all-retryable-errors/    retry-on conn-failure/' /etc/netns/edge/haproxy/haproxy.cfg
for m in api1 api2; do
  sudo perl -0pi -e 's/    upstream stock \{\n.*?\n    \}/    upstream stock {\n        zone stock 64k;\n        server 10.0.3.30:8000 max_conns=4;\n    }/s; s/proxy_next_upstream_tries 3/proxy_next_upstream_tries 1/' /etc/netns/$m/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
sudo systemctl reload haproxy@edge
sudo systemctl restart shoppers@office
for m in api1 api2; do
  sudo sed -i 's#location = /ready { return 200 "ready\\n"; }#location = /ready { proxy_pass http://stock/health; proxy_read_timeout 1s; }#' /etc/netns/$m/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
