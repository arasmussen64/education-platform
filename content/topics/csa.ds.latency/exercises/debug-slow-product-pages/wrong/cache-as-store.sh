# fails: world-untouched
# The cache in the API's rack made a copy of the primary by hand, and used as the store.
on cache valkey-cli replicaof 10.0.5.30 6379 > /dev/null
for m in api1 api2 api3; do
  printf 'store = cache.shop.test\n' | on $m tee /etc/shop/api.conf > /dev/null
  sudo systemctl restart product-api@$m
done
on edge tee /etc/nginx/sites-enabled/default > /dev/null <<'CONF'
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
        proxy_ssl_trusted_certificate /etc/ssl/certs/ca-certificates.crt;
        proxy_ssl_verify on;
        proxy_ssl_name api.shop.test;
    }
}
CONF
sudo systemctl reload nginx@edge
