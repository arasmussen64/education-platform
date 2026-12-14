# fails: one-fetch-at-a-time
# The lock filled in, the two lines for an expired copy left switched off.
on edge sed -i \
  -e 's/#proxy_cache_valid 200 \.\.\.;/proxy_cache_valid 200 3s;/' \
  -e 's/#proxy_cache_lock \.\.\.;/proxy_cache_lock on;/' \
  -e 's/#proxy_cache_use_stale \.\.\.;/#proxy_cache_use_stale ...;/' \
  -e 's/#proxy_cache_background_update \.\.\.;/#proxy_cache_background_update ...;/' \
  /etc/nginx/sites-enabled/default
sudo systemctl reload nginx@edge
