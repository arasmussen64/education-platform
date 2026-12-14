#!/bin/bash
# Each gap filled and its # taken away: the copy kept 3 seconds, the lock on,
# the expired copy handed out while one request fetches ("updating"), and
# that fetch in the background. Then the test and the reload.
# sed -i -e 's/OLD/NEW/' FILE changes lines in place, as edits in nano would.
on edge sed -i \
  -e 's/#proxy_cache_valid 200 \.\.\.;/proxy_cache_valid 200 3s;/' \
  -e 's/#proxy_cache_lock \.\.\.;/proxy_cache_lock on;/' \
  -e 's/#proxy_cache_use_stale \.\.\.;/proxy_cache_use_stale updating;/' \
  -e 's/#proxy_cache_background_update \.\.\.;/proxy_cache_background_update on;/' \
  /etc/nginx/sites-enabled/default
on edge nginx -t
sudo systemctl reload nginx@edge
