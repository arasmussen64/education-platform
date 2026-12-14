# fails: cache-keeps-products
# Fresh prices by keeping products only 5 seconds, against the database team's 5 minutes.
on cache sed -i 's/^maxmemory .*/maxmemory 16mb/' /etc/valkey/valkey.conf
sudo systemctl restart valkey@cache
on api sed -i -e 's/^TTL=.*/TTL=5/' -e 's/^TTL_JITTER=.*/TTL_JITTER=0/' /etc/shop/catalog.conf
sudo systemctl restart catalog@api
on edge sed -i 's/proxy_cache_use_stale error/proxy_cache_use_stale updating error/' /etc/nginx/sites-enabled/default
sudo systemctl reload nginx@edge
