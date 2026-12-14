# fails: survives-blips
# Retries switched off everywhere: no storm can start, but every search
# that meets a blip fails.
on office sed -i 's/^MAX_ATTEMPTS=.*/MAX_ATTEMPTS=1/' /etc/shop/shoppers.conf
sudo systemctl restart shoppers@office
on edge sed -i 's/^    retries 3/    retries 0/; /retry-on/d' /etc/haproxy/haproxy.cfg
sudo systemctl reload haproxy@edge
for m in api1 api2; do
  on $m sed -i 's/proxy_next_upstream_tries 3/proxy_next_upstream_tries 1/' /etc/nginx/nginx.conf
  sudo systemctl reload nginx@$m
done
