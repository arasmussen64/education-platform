# fails: one-fetch-at-a-time
# No bursts at the edge because the edge keeps nothing: every customer's request reaches the catalog.
on cache sed -i 's/^maxmemory .*/maxmemory 16mb/' /etc/valkey/valkey.conf
sudo systemctl restart valkey@cache
on api sed -i 's/^ON_WRITE=.*/ON_WRITE=delete/' /etc/shop/catalog.conf
sudo systemctl restart catalog@api
on edge sed -i 's/proxy_cache shop;/proxy_cache off;/' /etc/nginx/sites-enabled/default
sudo systemctl reload nginx@edge
