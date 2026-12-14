# fails: in-a-hiccup
# Only the edge's retries fixed: nginx still resends orders and retries slow
# lookups, and /ready still asks the stock service.
on edge sed -i 's/^    retry-on all-retryable-errors/    retry-on conn-failure/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@edge
