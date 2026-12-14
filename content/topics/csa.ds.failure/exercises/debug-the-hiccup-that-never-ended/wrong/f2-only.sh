# fails: in-a-hiccup
# Only nginx's retries fixed: the edge still resends orders and slow
# requests, and /ready still asks the stock service.
for m in api1 api2; do
  on $m sed -i 's/proxy_next_upstream error timeout non_idempotent;/proxy_next_upstream error timeout;/; s/proxy_next_upstream_tries 2;/proxy_next_upstream_tries 1;/' /etc/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
