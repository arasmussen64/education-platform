# fails: survives-blips
#!/bin/bash
set -e
sudo sed -i 's/^MAX_ATTEMPTS=.*/MAX_ATTEMPTS=1/' /etc/netns/office/shop/shoppers.conf
sudo sed -i 's/^    retries 3/    retries 0/; /retry-on/d' /etc/netns/edge/haproxy/haproxy.cfg
for m in api1 api2; do sudo sed -i 's/proxy_next_upstream_tries 3/proxy_next_upstream_tries 1/' /etc/netns/$m/nginx/nginx.conf; sudo systemctl reload nginx@$m; done
sudo systemctl reload haproxy@edge; sudo systemctl restart shoppers@office
