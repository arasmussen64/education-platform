# fails: cache-keeps-products
# The limit raised in the running Valkey only; its file still says 1 MB, so the next restart brings the fault back.
on cache valkey-cli CONFIG SET maxmemory 16mb
on api sed -i 's/^ON_WRITE=.*/ON_WRITE=delete/' /etc/shop/catalog.conf
sudo systemctl restart catalog@api
on edge sed -i 's/proxy_cache_use_stale error/proxy_cache_use_stale updating error/' /etc/nginx/sites-enabled/default
sudo systemctl reload nginx@edge
