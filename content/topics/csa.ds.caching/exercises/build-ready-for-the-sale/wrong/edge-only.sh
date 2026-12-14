# fails: expiries-spread
# The edge is ready, but the catalog's own cache is left off, and the app doesn't go through the edge: the warm-up has nothing to fill.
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
sudo systemctl reload nginx@edge
on api tee /etc/shop/catalog.conf > /dev/null <<'CONF'
CACHE=off
TTL=60
TTL_JITTER=50
ON_WRITE=delete
CONF
sudo systemctl restart catalog@api
