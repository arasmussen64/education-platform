# fails: price-change-shows
# The spread is right, but a price change now leaves the old copy for up to 150 seconds.
on api tee /etc/shop/catalog.conf > /dev/null <<'CONF'
CACHE=on
TTL=120
TTL_JITTER=25
ON_WRITE=none
CONF
sudo systemctl restart catalog@api
shop-admin warm
