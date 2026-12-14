#!/bin/bash
# The edge keeps product pages 3 seconds (proxy_cache_valid), lets one
# request at a time fetch a page it has no copy of (proxy_cache_lock), and
# hands out the expired copy while one background request fetches the new
# one (proxy_cache_use_stale updating, proxy_cache_background_update).
# Only /product/ is cached, so /account is never kept. The catalog keeps
# products in Valkey (cache-aside) 60 to 90 seconds (TTL 60, jitter 50%) and
# deletes a product's copy when its price changes.
# Each "tee FILE <<'CONF'" writes the lines up to CONF into FILE on that
# machine, as you would by typing them into nano.
on edge tee /etc/nginx/sites-enabled/default > /dev/null <<'CONF'
proxy_cache_path /var/lib/nginx/shop-cache keys_zone=shop:10m max_size=100m inactive=10m use_temp_path=off;

server {
    listen 80 default_server;
    server_name www.shop.test;

    location /product/ {
        proxy_pass http://10.0.5.20:8000;
        proxy_cache shop;
        proxy_cache_valid 200 3s;
        proxy_cache_lock on;
        proxy_cache_use_stale updating;
        proxy_cache_background_update on;
    }

    location / {
        proxy_pass http://10.0.5.20:8000;
    }
}
CONF
on edge nginx -t
sudo systemctl reload nginx@edge
on api tee /etc/shop/catalog.conf > /dev/null <<'CONF'
CACHE=on
TTL=60
TTL_JITTER=50
ON_WRITE=delete
CONF
sudo systemctl restart catalog@api
