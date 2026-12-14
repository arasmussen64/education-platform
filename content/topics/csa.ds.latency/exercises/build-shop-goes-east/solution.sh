# The Tokyo servers read from the replica in their next zone (2 ms), not from
# the primary in Frankfurt (232 ms, three times a request). Each reads its
# file only when it starts.
for m in api1 api2; do
  on $m tee /etc/shop/api.conf > /dev/null <<'CONF'
# Where this API server reads its products from: the name of a store.
store = replica.shop.test
CONF
  sudo systemctl restart product-api@$m
done
# The edge: TLS for the customers; the two Tokyo servers sharing the
# requests, Frankfurt kept for when neither answers ("backup"); connections
# to them kept open, which nginx 1.24 does only with all three lines
# (keepalive, HTTP/1.1, an empty Connection header); every request to the
# API encrypted, with the server's certificate checked against its name.
# "tee FILE <<'CONF' ... CONF" writes the lines between the two CONFs into
# FILE, here the edge's own site file.
on edge tee /etc/nginx/sites-enabled/default > /dev/null <<'CONF'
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
        proxy_ssl_trusted_certificate /etc/ssl/certs/ca-certificates.crt;
        proxy_ssl_verify on;
        proxy_ssl_name api.shop.test;
    }
}
CONF
on edge nginx -t
# Started now, and at every boot.
sudo systemctl enable --now nginx@edge
# The budget sheet for a request served from Tokyo: one crossing of each
# hop (the connection to Tokyo is kept), three reads at 2 ms, 5 ms of work.
cat > ~/budget.txt <<'SHEET'
target 170
hop office-edge rtt 10 trips 1
hop edge-api rtt 70 trips 1
hop api-store rtt 2 trips 3
work api 5
total 91
verdict keeps
SHEET
