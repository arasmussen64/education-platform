# fails: flags-running
# The flag service stopped in step 6 and never started again.
netlab show
on office curl -s http://shop.test/product/42
on edge cat /etc/nginx/sites-enabled/gateway
sudo systemctl stop dep@recs
on office curl -s -w '%{http_code}\n' http://shop.test/product/42
sudo journalctl -u shop-web@edge -n 1 -o cat --no-pager
on edge tee /etc/nginx/sites-enabled/gateway > /dev/null <<'END'
server {
    listen 127.0.0.1:8080;
    location /catalog/ {
        proxy_pass http://svc.shop.test:8081;
    }
    location /recs/ {
        proxy_pass http://svc.shop.test:8082;
        proxy_intercept_errors on;
        error_page 500 502 503 504 =200 /fallback/recs.html;
    }
    location /fallback/ {
        root /var/www;
    }
    location /reviews/ {
        proxy_pass http://svc.shop.test:8083;
    }
    location /orders {
        proxy_pass http://svc.shop.test:8085;
    }
}
END
on edge nginx -t
sudo systemctl reload nginx@edge
on office curl -s http://shop.test/product/42
sudo systemctl start dep@recs
sudo systemctl kill -s SIGSTOP dep@recs
on office curl -s -o /dev/null -w '%{http_code} in %{time_total} s\n' http://shop.test/product/42
on edge sed -i 's|proxy_pass http://svc.shop.test:8082;|&\n        proxy_connect_timeout 1s;\n        proxy_read_timeout 1s;|' /etc/nginx/sites-enabled/gateway
sudo systemctl reload nginx@edge
on office curl -s -o /dev/null -w '%{http_code} in %{time_total} s\n' http://shop.test/product/42
sudo systemctl kill -s SIGCONT dep@recs
on svc cat /run/dep/recs.count
on office curl -s -o /dev/null http://shop.test/product/42
on svc cat /run/dep/recs.count
on flags sed -i 's/"defaultVariant": "on"/"defaultVariant": "off"/' /etc/flagd/flags.json
sleep 1
on office curl -s -X POST -H 'Content-Type: application/json' -d '{}' http://flags.shop.test:8016/ofrep/v1/evaluate/flags/recs-block; echo
on office curl -s -o /dev/null http://shop.test/product/42
on svc cat /run/dep/recs.count
on flags sed -i 's/"defaultVariant": "off"/"defaultVariant": "on"/' /etc/flagd/flags.json
sudo systemctl stop flagd@flags
on office curl -s http://shop.test/product/42 | grep -c 'Customers also bought'
sudo journalctl -u shop-web@edge -n 2 -o cat --no-pager
sudo systemctl stop dep@auth
on office curl -s -o /dev/null -w '%{http_code}\n' -b session=alice-7f3a9c http://shop.test/account/orders
sudo systemctl start dep@auth
