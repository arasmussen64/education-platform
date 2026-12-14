# fails: edge-keeps-the-rules
# A ten-minute cache at the edge as well: a changed price isn't seen.
for m in api1 api2; do
  on $m tee /etc/shop/api.conf > /dev/null <<'CONF'
# Where this API server reads its products from: the name of a store.
store = replica.shop.test
CONF
  sudo systemctl restart product-api@$m
done
on edge tee /etc/nginx/sites-enabled/default > /dev/null <<'CONF'
proxy_cache_path /var/lib/nginx/shopcache keys_zone=shop:1m;

upstream shop_api {
    server api1.shop.test:8443;
    server api2.shop.test:8443;
    server apieu.shop.test:8443 backup;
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
sudo systemctl enable --now nginx@edge
cat > ~/budget.txt <<'SHEET'
target 170
hop office-edge rtt 10 trips 1
hop edge-api rtt 70 trips 1
hop api-store rtt 2 trips 3
work api 5
total 91
verdict keeps
SHEET
