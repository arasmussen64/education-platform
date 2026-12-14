# fails: expiries-spread
# Every product gets the same 120 seconds, so all of them expire in the same second after a warm-up.
on api tee /etc/shop/catalog.conf > /dev/null <<'CONF'
CACHE=on
TTL=120
TTL_JITTER=0
ON_WRITE=delete
CONF
sudo systemctl restart catalog@api
shop-admin warm
