# fails: catalog-stale
# The copy served when the catalog is stopped (error) but not when it hangs (timeout).
# Otherwise the reference fix: the four gaps filled with sed -i (in the lab, nano
# does the same), then nginx checked and started with the filled file, for good.
set -e
on edge sed -i 's|inactive=___;|inactive=1h;|' /etc/nginx/sites-enabled/gateway
on edge sed -i 's|proxy_cache ___;|proxy_cache catalog;|' /etc/nginx/sites-enabled/gateway
on edge sed -i 's|proxy_cache_use_stale ___ ___ |proxy_cache_use_stale error invalid_header |' /etc/nginx/sites-enabled/gateway
on edge nginx -t
sudo systemctl enable --now nginx@edge
