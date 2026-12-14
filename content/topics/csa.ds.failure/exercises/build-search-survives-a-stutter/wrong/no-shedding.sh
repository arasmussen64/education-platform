# fails: holds-in-a-stutter
# Retries in one place with a budget and jittered backoff, but nothing
# refuses the lookups search can't start: its queue fills in the stutter.
on office sed -i 's/^BACKOFF_MS=.*/BACKOFF_MS=100/; s/^BACKOFF_CAP_MS=.*/BACKOFF_CAP_MS=1000/; s/^JITTER=.*/JITTER=full/; s/^RETRY_BUDGET=.*/RETRY_BUDGET=10/' /etc/shop/shoppers.conf
sudo systemctl restart shoppers@office
on edge sed -i 's/^    retries 3/    retries 2/; s/^    retry-on all-retryable-errors/    retry-on conn-failure/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@edge
for m in api1 api2; do
  on $m sed -i 's/proxy_next_upstream_tries 3/proxy_next_upstream_tries 1/' /etc/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
