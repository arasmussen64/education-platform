# fails: one-fetch-at-a-time
# The wrong reason for a stale copy: only when the catalog fails, not while one request is fetching.
on edge sed -i \
  -e 's/#proxy_cache_valid 200 \.\.\.;/proxy_cache_valid 200 3s;/' \
  -e 's/#proxy_cache_lock \.\.\.;/proxy_cache_lock on;/' \
  -e 's/#proxy_cache_use_stale \.\.\.;/proxy_cache_use_stale error timeout;/' \
  -e 's/#proxy_cache_background_update \.\.\.;/proxy_cache_background_update on;/' \
  /etc/nginx/sites-enabled/default
sudo systemctl reload nginx@edge
