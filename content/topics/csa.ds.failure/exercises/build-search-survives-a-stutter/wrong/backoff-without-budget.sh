# fails: holds-in-a-stutter
# Retries in one place, the apps, with long backoff and full jitter but no
# budget: every search still makes all its tries, only later.
on office sed -i 's/^BACKOFF_MS=.*/BACKOFF_MS=1000/; s/^BACKOFF_CAP_MS=.*/BACKOFF_CAP_MS=8000/; s/^JITTER=.*/JITTER=full/' /etc/shop/shoppers.conf
sudo systemctl restart shoppers@office
on edge sed -i 's/^    retries 3/    retries 0/; /retry-on/d' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@edge
for m in api1 api2; do
  on $m sed -i 's/proxy_next_upstream_tries 3/proxy_next_upstream_tries 1/' /etc/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
