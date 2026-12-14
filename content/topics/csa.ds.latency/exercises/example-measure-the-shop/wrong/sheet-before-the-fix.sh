# fails: sheet-consistent
# The edge fixed, but the sheet written for the chain before the fix (three crossings of the ocean).
on edge tee /etc/nginx/sites-enabled/default > /dev/null <<'CONF'
# The shop's edge: it answers customers at https://www.shop.test and passes
# every request to the shop's API in the other region, over TLS, on
# connections it keeps open.
upstream shop_api {
    server api1.shop.test:8443;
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
cat > ~/example/results.txt <<'END'
rack-ms 0.015
zone-ms 2.391
continent-ms 150.783
part-p50-ms 5.8
part-p99-ms 207.3
page-p50-ms 11.7
page-p90-ms 212.1
page-slow-percent 18.3
END
cat > ~/example/sheet.txt <<'END'
target 150
hop office-edge rtt 20 trips 1
hop edge-api rtt 80 trips 3
hop api-store rtt 2 trips 3
work api 5
total 271
verdict breaks
END
