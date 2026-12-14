# fails: expiries-spread
# Spread enough, but 150 plus up to 20% keeps some copies 180 seconds, past the 150 allowed.
on api tee /etc/shop/catalog.conf > /dev/null <<'CONF'
CACHE=on
TTL=150
TTL_JITTER=20
ON_WRITE=delete
CONF
sudo systemctl restart catalog@api
shop-admin warm
