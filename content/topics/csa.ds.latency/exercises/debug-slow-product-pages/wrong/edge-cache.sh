# fails: edge-keeps-the-rules
# Everything fixed, and a ten-minute cache at the edge as well: a changed price isn't seen.
for m in api1 api2 api3; do
  printf 'store = replica.shop.test\n' | on $m tee /etc/shop/api.conf > /dev/null
  sudo systemctl restart product-api@$m
done
on edge tee /etc/nginx/sites-enabled/default > /dev/null <<'CONF'
proxy_cache_path /var/lib/nginx/shopcache keys_zone=shop:1m;

upstream shop_api {
    server api1.shop.test:8443;
    server api2.shop.test:8443;
    server api3.shop.test:8443 down;
    keepalive 8;
}

server {
    listen 443 ssl;
    server_name www.shop.test;
    ssl_certificate     /usr/local/share/shop/tls/www.crt;
    ssl_certificate_key /usr/local/share/shop/tls/www.key;

    location / {
        proxy_pass https://shop_api;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_cache shop;
        proxy_cache_valid 200 10m;
        proxy_ssl_trusted_certificate /etc/ssl/certs/ca-certificates.crt;
        proxy_ssl_verify on;
        proxy_ssl_name api.shop.test;
    }
}
CONF
sudo systemctl reload nginx@edge
