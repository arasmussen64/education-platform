# fails: edge-keeps-copies
# Every gap filled but the last switched off: one request still updates an expired copy, but the customer who sends it waits for the catalog.
on edge sed -i \
  -e 's/#proxy_cache_valid 200 \.\.\.;/proxy_cache_valid 200 3s;/' \
  -e 's/#proxy_cache_lock \.\.\.;/proxy_cache_lock on;/' \
  -e 's/#proxy_cache_use_stale \.\.\.;/proxy_cache_use_stale updating;/' \
  -e 's/#proxy_cache_background_update \.\.\.;/proxy_cache_background_update off;/' \
  /etc/nginx/sites-enabled/default
sudo systemctl reload nginx@edge
