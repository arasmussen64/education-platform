#!/bin/bash
# The edge keeps product pages 5 s, coalesces the first fetch (lock) and serves
# the old copy while one request refreshes it (stale-while-revalidate); the
# catalog keeps products in Valkey (cache-aside), deletes a product's copy when
# its price changes, and spreads expiries with jitter.
on edge tee /etc/nginx/sites-enabled/default > /dev/null <<'CONF'
proxy_cache_path /var/lib/nginx/shop-cache keys_zone=shop:10m max_size=100m inactive=10m use_temp_path=off;

server {
    listen 80 default_server;
    server_name www.shop.internal;

    location /product/ {
        proxy_pass http://10.0.5.20:8000;
        proxy_cache shop;
        proxy_cache_valid 200 5s;
        proxy_cache_lock on;
        proxy_cache_use_stale updating;
        proxy_cache_background_update on;
    }

    location / {
        proxy_pass http://10.0.5.20:8000;
    }
}
CONF
sudo systemctl reload nginx@edge
on api tee /etc/shop/catalog.conf > /dev/null <<'CONF'
CACHE=on
TTL=60
TTL_JITTER=50
ON_WRITE=delete
CONF
sudo systemctl restart catalog@api
sleep 2
