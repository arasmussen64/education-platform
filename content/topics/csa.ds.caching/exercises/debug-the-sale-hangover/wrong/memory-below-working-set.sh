# fails: app-traffic-within-budget
# Valkey given some room, but 2 MB holds about a thousand products, less than the app's working set: it keeps evicting what the app asks for next.
on cache sed -i 's/^maxmemory .*/maxmemory 2mb/' /etc/valkey/valkey.conf
sudo systemctl restart valkey@cache
on api sed -i 's/^ON_WRITE=.*/ON_WRITE=delete/' /etc/shop/catalog.conf
sudo systemctl restart catalog@api
on edge sed -i 's/proxy_cache_use_stale error/proxy_cache_use_stale updating error/' /etc/nginx/sites-enabled/default
sudo systemctl reload nginx@edge
