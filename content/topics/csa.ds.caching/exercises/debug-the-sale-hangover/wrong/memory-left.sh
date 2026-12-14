# fails: app-traffic-within-budget
# The invalidation and the edge fixed; Valkey still refuses every product.
on api sed -i 's/^ON_WRITE=.*/ON_WRITE=delete/' /etc/shop/catalog.conf
sudo systemctl restart catalog@api
on edge sed -i 's/proxy_cache_use_stale error/proxy_cache_use_stale updating error/' /etc/nginx/sites-enabled/default
sudo systemctl reload nginx@edge
