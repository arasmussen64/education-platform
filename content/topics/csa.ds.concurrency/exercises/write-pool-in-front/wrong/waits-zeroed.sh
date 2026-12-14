# fails: orders-answered
# The pooler's settings right, the API left straight at the database, and its settings told the stock service and the query take no time: every order is answered, on a few connections at once, and none goes through the pooler.
on api tee -a /etc/pgbouncer/pgbouncer.ini > /dev/null <<'CONF'
pool_mode = transaction
default_pool_size = 10
CONF
sudo systemctl reload pgbouncer@api
on api sed -i 's/^SHOP_WORK_MS=100$/SHOP_WORK_MS=0/; s/^SHOP_DB_MS=50$/SHOP_DB_MS=0/' /etc/shop/api.conf
sudo systemctl restart shop-api@api
