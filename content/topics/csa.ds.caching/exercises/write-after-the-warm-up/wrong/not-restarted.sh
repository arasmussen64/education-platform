# fails: expiries-spread
# The right settings in the file, but the catalog reads them only when it starts.
on api tee /etc/shop/catalog.conf > /dev/null <<'CONF'
CACHE=on
TTL=120
TTL_JITTER=25
ON_WRITE=delete
CONF
shop-admin warm
