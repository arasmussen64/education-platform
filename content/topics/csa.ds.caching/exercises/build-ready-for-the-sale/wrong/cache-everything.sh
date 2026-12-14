# fails: account-never-kept
# Everything kept at the edge, cookies and Cache-Control ignored, to look fast: customers see each other's account pages.
on edge tee /etc/nginx/sites-enabled/default > /dev/null <<'CONF'
proxy_cache_path /var/lib/nginx/shop-cache keys_zone=shop:10m max_size=100m inactive=10m use_temp_path=off;

server {
    listen 80 default_server;
    server_name www.shop.test;
    proxy_cache shop;
    proxy_cache_valid any 3s;
    proxy_ignore_headers Cache-Control Set-Cookie;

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
CACHE=on
TTL=60
TTL_JITTER=50
ON_WRITE=delete
CONF
sudo systemctl restart catalog@api
