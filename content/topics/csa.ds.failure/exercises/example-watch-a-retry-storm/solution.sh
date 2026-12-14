netlab show
shop-watch 5
on office grep -E '^(TIMEOUT_MS|MAX_ATTEMPTS|RETRY_BUDGET)' /etc/shop/shoppers.conf
on edge grep -E 'timeout server|retries|retry-on' /etc/haproxy/haproxy.cfg
on api1 grep -E 'server |proxy_read_timeout|proxy_next_upstream' /etc/nginx/nginx.conf
cat > ~/example/notes.txt <<'END'
apps 3 tries; edge retries 3, so 4 tries; nginx 3 tries
worst 36
END
sudo stock-stutter 5
shop-watch 12 | tee ~/example/storm.txt
on edge sed -i 's/^    retry-on all-retryable-errors/    retry-on conn-failure/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@edge
for m in api1 api2; do on $m sed -i 's/proxy_next_upstream_tries 3;/proxy_next_upstream_tries 1;/' /etc/nginx/nginx.conf; sudo systemctl reload nginx@$m; done
on office sed -i 's/^RETRY_BUDGET=.*/RETRY_BUDGET=10/' /etc/shop/shoppers.conf
sudo systemctl restart shoppers@office
for m in api1 api2; do on $m sed -i 's#location = /ready { return 200 "ready\\n"; }#location = /ready { proxy_pass http://stock/health; proxy_read_timeout 1s; }#' /etc/nginx/nginx.conf; sudo systemctl reload nginx@$m; done
for i in $(seq 1 10); do on office curl -s -o /dev/null -m 1 -w '%{http_code} ' http://shop.test/; sleep 0.5; done; echo
for m in api1 api2; do on $m sed -i 's#location = /ready { proxy_pass http://stock/health; proxy_read_timeout 1s; }#location = /ready { return 200 "ready\\n"; }#' /etc/nginx/nginx.conf; sudo systemctl reload nginx@$m; done
