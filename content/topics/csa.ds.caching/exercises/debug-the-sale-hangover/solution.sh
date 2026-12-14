#!/bin/bash
# Three faults. (1) Valkey's memory limit, 1 MB, is below what an empty
# Valkey already uses, so it refuses every product (OOM in the catalog's
# journal, no hits): give it room, within the 32 MB rule, and restart it to
# read the file. (2) A price change does nothing to the cached copy, which
# lives 10 minutes: delete it on a write, keeping the TTL the database team
# asked for. (3) The edge's lock covers only a page it has no copy of; an
# expired copy needs "updating", so one request refreshes it while the rest
# get the old copy.
# sed -i 's/OLD/NEW/' FILE changes the line in place, as an edit in nano would.
on cache sed -i 's/^maxmemory .*/maxmemory 16mb/' /etc/valkey/valkey.conf
sudo systemctl restart valkey@cache
on api sed -i 's/^ON_WRITE=.*/ON_WRITE=delete/' /etc/shop/catalog.conf
sudo systemctl restart catalog@api
on edge sed -i 's/proxy_cache_use_stale error/proxy_cache_use_stale updating error/' /etc/nginx/sites-enabled/default
on edge nginx -t
sudo systemctl reload nginx@edge
