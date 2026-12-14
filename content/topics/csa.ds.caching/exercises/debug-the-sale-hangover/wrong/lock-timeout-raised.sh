# fails: one-fetch-at-a-time
# The plausible wrong theory: the lock's timeout is too short. A longer wait changes nothing for a copy that has expired.
on cache sed -i 's/^maxmemory .*/maxmemory 16mb/' /etc/valkey/valkey.conf
sudo systemctl restart valkey@cache
on api sed -i 's/^ON_WRITE=.*/ON_WRITE=delete/' /etc/shop/catalog.conf
sudo systemctl restart catalog@api
on edge sed -i 's/proxy_cache_lock on;/proxy_cache_lock on;\n        proxy_cache_lock_timeout 30s;/' /etc/nginx/sites-enabled/default
sudo systemctl reload nginx@edge
