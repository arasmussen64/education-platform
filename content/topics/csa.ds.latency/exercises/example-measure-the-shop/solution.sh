netlab show
on api1 ping -c 3 -i 0.2 cache.shop.test
on api1 ping -c 3 -i 0.2 replica.shop.test
on api1 ping -c 3 -i 0.2 primary.shop.test
on edge ping -c 3 -i 0.2 api1.shop.test
on api1 valkey-benchmark -h cache.shop.test -t get -c 1 -n 200 -q
on api1 valkey-benchmark -h replica.shop.test -t get -c 1 -n 200 -q
on api1 valkey-benchmark -h primary.shop.test -t get -c 1 -n 10 -q
time on api1 valkey-benchmark -h primary.shop.test -t get -c 1 -n 20 -q
time on api1 valkey-benchmark -h primary.shop.test -t get -c 1 -n 20 -P 20 -q
on edge curl -s -o /dev/null -o /dev/null -w 'connect %{time_connect} tls %{time_appconnect} first-byte %{time_starttransfer}\n' --connect-to api.shop.test:8443:api1.shop.test:8443 https://api.shop.test:8443/product/7 https://api.shop.test:8443/product/8
on edge curl -s -o /dev/null -o /dev/null -w 'connect %{time_connect} tls %{time_appconnect} first-byte %{time_starttransfer}\n' --connect-to api.shop.test:8443:api1.shop.test:8443 https://api.shop.test:8443/product/7 https://api.shop.test:8443/product/8
on office curl -s -o /dev/null -D - -w 'total %{time_total}\n' https://www.shop.test/product/7
on edge tail -n 3 /var/log/nginx/access.log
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
for i in 1 2 3; do on office curl -s -o /dev/null -w 'total %{time_total}\n' https://www.shop.test/product/7; done
on edge tail -n 3 /var/log/nginx/access.log
on cache hey -n 200 -c 1 http://page.shop.test:9001/
on cache hey -n 100 -c 1 http://page.shop.test:8090/page
awk 'BEGIN { printf "%.1f\n", (1 - 0.98 ^ 10) * 100 }'
on office hey -n 100 -c 4 https://www.shop.test/product/7
on office hey -n 100 -c 4 https://www.shop.test/product/7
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
hop edge-api rtt 80 trips 1
hop api-store rtt 2 trips 3
work api 5
total 111
verdict keeps
END
cat ~/example/results.txt ~/example/sheet.txt
