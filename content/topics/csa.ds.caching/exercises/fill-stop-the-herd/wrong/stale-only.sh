# fails: one-fetch-at-a-time
# The expired copy handled, the lock left switched off: a page the edge has never had goes to every waiting request.
on edge sed -i \
  -e 's/#proxy_cache_valid 200 \.\.\.;/proxy_cache_valid 200 3s;/' \
  -e 's/#proxy_cache_lock \.\.\.;/#proxy_cache_lock ...;/' \
  -e 's/#proxy_cache_use_stale \.\.\.;/proxy_cache_use_stale updating;/' \
  -e 's/#proxy_cache_background_update \.\.\.;/proxy_cache_background_update on;/' \
  /etc/nginx/sites-enabled/default
sudo systemctl reload nginx@edge
