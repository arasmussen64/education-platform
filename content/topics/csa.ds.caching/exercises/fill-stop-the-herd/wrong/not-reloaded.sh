# fails: edge-keeps-copies
# Every gap filled, but nginx still runs the file it read at boot.
on edge sed -i \
  -e 's/#proxy_cache_valid 200 \.\.\.;/proxy_cache_valid 200 3s;/' \
  -e 's/#proxy_cache_lock \.\.\.;/proxy_cache_lock on;/' \
  -e 's/#proxy_cache_use_stale \.\.\.;/proxy_cache_use_stale updating;/' \
  -e 's/#proxy_cache_background_update \.\.\.;/proxy_cache_background_update on;/' \
  /etc/nginx/sites-enabled/default
