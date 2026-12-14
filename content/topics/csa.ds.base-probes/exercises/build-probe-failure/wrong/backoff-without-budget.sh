# fails: not-flooded
#!/bin/bash
set -e
sudo sed -i 's/^BACKOFF_MS=.*/BACKOFF_MS=1000/; s/^BACKOFF_CAP_MS=.*/BACKOFF_CAP_MS=8000/; s/^JITTER=.*/JITTER=full/' /etc/netns/office/shop/shoppers.conf
sudo sed -i 's/^    retries 3/    retries 0/; /retry-on/d' /etc/netns/edge/haproxy/haproxy.cfg
for m in api1 api2; do sudo sed -i 's/proxy_next_upstream_tries 3/proxy_next_upstream_tries 1/' /etc/netns/$m/nginx/nginx.conf; sudo systemctl reload nginx@$m; done
sudo systemctl reload haproxy@edge; sudo systemctl restart shoppers@office
