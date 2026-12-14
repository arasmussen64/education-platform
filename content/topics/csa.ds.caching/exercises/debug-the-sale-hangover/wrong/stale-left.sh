# fails: price-change-shows
# Valkey and the edge fixed; a price change still leaves the old copy for 10 minutes.
on cache sed -i 's/^maxmemory .*/maxmemory 16mb/' /etc/valkey/valkey.conf
sudo systemctl restart valkey@cache
on edge sed -i 's/proxy_cache_use_stale error/proxy_cache_use_stale updating error/' /etc/nginx/sites-enabled/default
sudo systemctl reload nginx@edge
