# The three faults, and the fix for each.
#
# 1. Every API server reads its products from the primary store on another
#    continent: three reads one after another at 150 ms each (Server-Timing
#    says store;dur=452). The replica in the next zone holds the same
#    products 2 ms away. Each server reads its file only when it starts, so
#    each is restarted.
for m in api1 api2 api3; do
  on $m tee /etc/shop/api.conf > /dev/null <<'CONF'
# Where this API server reads its products from: the name of a store.
store = replica.shop.test
CONF
  sudo systemctl restart product-api@$m
done
# 2. The edge opens a new TLS connection across the ocean for every request
#    (the log says connect=0.160: two round trips of 80 ms before the request
#    even leaves). nginx 1.24 keeps connections to an upstream only with all
#    three lines: keepalive in the upstream block, HTTP/1.1, and an empty
#    Connection header.
# 3. Once the median is fixed, the slowest requests are still over a second,
#    and the log's slowest lines all name 10.0.3.2:8443: api3's link loses
#    one packet in five (ping -c 100 api3.shop.test from the edge). The link
#    is the world as it is, so api3 leaves the rotation ("down").
# "tee FILE <<'CONF' ... CONF" writes the lines between the two CONFs into FILE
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
on edge nginx -t
sudo systemctl reload nginx@edge
