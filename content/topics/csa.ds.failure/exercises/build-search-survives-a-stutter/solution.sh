# Retries in one place, the apps, with a budget of 10% and jittered backoff;
# the edge retries only a connection that never reached an API machine, on
# the other one; each API machine passes at most four searches at a time to
# search and tries it once, refusing the rest at once.
# "on M sed -i 's/OLD/NEW/' FILE" changes a line of machine M's file in
# place; "on M tee FILE <<'END'" writes the lines up to END into it. In the
# lab you would make the same changes in nano ("on office nano FILE").
on office sed -i 's/^BACKOFF_MS=.*/BACKOFF_MS=100/; s/^BACKOFF_CAP_MS=.*/BACKOFF_CAP_MS=1000/; s/^JITTER=.*/JITTER=full/; s/^RETRY_BUDGET=.*/RETRY_BUDGET=10/' /etc/shop/shoppers.conf
sudo systemctl restart shoppers@office
on edge sed -i 's/^    retries 3/    retries 2/; s/^    retry-on all-retryable-errors/    retry-on conn-failure/' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@edge
for m in api1 api2; do
  on $m tee /etc/nginx/nginx.conf > /dev/null <<'END'
# This API machine: nginx answers the shop's front page itself and passes
# searches on to the search service, at most four at a time, trying it once.
worker_processes 2;
worker_rlimit_nofile 65536;
pid /run/nginx.pid;
events { worker_connections 8192; }
http {
    access_log off;
    upstream search {
        zone search 64k;
        server search.shop.test:8000 max_conns=4;
    }
    server {
        listen 8080;
        location = / { return 200 "the shop's front page\n"; }
        location = /ready { return 200 "ready\n"; }
        location /search/ {
            proxy_pass http://search;
            proxy_connect_timeout 1s;
            proxy_read_timeout 500ms;
            proxy_next_upstream error timeout http_502 http_503 http_504;
            proxy_next_upstream_tries 1;
        }
    }
}
END
  sudo systemctl reload nginx@$m
done
