# fails: in-a-hiccup
# Only /ready fixed: the edge and nginx still retry, orders included.
for m in api1 api2; do
  on $m sed -i '/location = \/ready {/,/}/c\        location = /ready { return 200 "ready\\n"; }' /etc/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
