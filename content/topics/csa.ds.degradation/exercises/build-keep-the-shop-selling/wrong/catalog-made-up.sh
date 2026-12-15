# fails: catalog-stale
# The catalog treated as optional: an empty block in its place, so a product nobody has seen opens.
# Otherwise the reference fix: the gateway rewritten whole, then the flag file. "on
# edge tee FILE > /dev/null <<'EOF' ... EOF" writes every line up to EOF
# into FILE on edge, as saving it in nano would.
set -e
on edge tee /etc/nginx/sites-enabled/gateway > /dev/null <<'EOF'
# The gateway: shop-web asks here for each part of a page.
# Copies of the catalog's answers, kept on edge's disk (they last a restart).
proxy_cache_path /var/lib/nginx/catalog keys_zone=catalog:1m inactive=10m;

server {
    listen 127.0.0.1:8080;

    # Essential: no page without it. A copy stored in the last 10 minutes is
    # better than no page; a product never seen gets no made-up price.
    location /catalog/ {
        proxy_pass http://svc.shop.test:8081;
        proxy_cache catalog;
        proxy_cache_use_stale error timeout http_500 http_502 http_503 http_504;
        proxy_intercept_errors on;
        error_page 500 502 503 504 =200 /fallback/empty.html;
        proxy_connect_timeout 1s;
        proxy_read_timeout 1s;
    }

    # Optional: the static "Popular this week" block, within a second.
    location /recs/ {
        proxy_pass http://svc.shop.test:8082;
        proxy_connect_timeout 1s;
        proxy_read_timeout 1s;
        proxy_intercept_errors on;
        error_page 500 502 503 504 =200 /fallback/recs.html;
    }

    # Optional: the page goes out without the stars.
    location /reviews/ {
        proxy_pass http://svc.shop.test:8083;
        proxy_connect_timeout 1s;
        proxy_read_timeout 1s;
        proxy_intercept_errors on;
        error_page 500 502 503 504 =200 /fallback/empty.html;
    }

    location /fallback/ {
        root /var/www;
    }

    location /orders {
        proxy_pass http://svc.shop.test:8085;
    }
}
EOF
on edge nginx -t
sudo systemctl reload nginx@edge
# The kill switch: ordering paused while the orders service is away.
# "open" is the word that opens it again.
on flags tee /etc/flagd/flags.json > /dev/null <<'EOF'
{
  "$schema": "https://flagd.dev/schema/v0/flags.json",
  "flags": {
    "recs-block": {
      "state": "ENABLED",
      "variants": { "on": true, "off": false },
      "defaultVariant": "on"
    },
    "ordering": {
      "state": "ENABLED",
      "variants": { "open": "open", "paused": "paused" },
      "defaultVariant": "paused"
    }
  }
}
EOF
