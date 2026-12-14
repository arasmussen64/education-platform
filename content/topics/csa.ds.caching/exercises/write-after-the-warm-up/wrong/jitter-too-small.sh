# fails: expiries-spread
# Some jitter, but 10% of 120 spreads the expiries over only 13 seconds: about 8% of the products a second.
on api tee /etc/shop/catalog.conf > /dev/null <<'CONF'
CACHE=on
TTL=120
TTL_JITTER=10
ON_WRITE=delete
CONF
sudo systemctl restart catalog@api
shop-admin warm
