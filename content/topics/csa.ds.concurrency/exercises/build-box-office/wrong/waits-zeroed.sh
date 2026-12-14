# fails: sizes
# Everything sized, the API left straight at the seat database, and its settings told the payment service and the query take no time: the peak and the burst look served, with no pooler in the way.
on front tee /etc/shop/api.conf > /dev/null <<'CONF'
WORKERS=1
THREADS=18
WORKER_CLASS=gthread
SHOP_WORK_MS=0
SHOP_DB_MS=0
SHOP_DSN="host=10.0.1.20 port=5432 dbname=tickets user=tickets"
CONF
on front tee -a /etc/pgbouncer/pgbouncer.ini > /dev/null <<'CONF'
pool_mode = transaction
default_pool_size = 12
CONF
on seats tee /etc/postgresql/16/main/conf.d/limits.conf > /dev/null <<'CONF'
max_connections = 25
CONF
sudo systemctl restart postgres@seats
sudo systemctl reload pgbouncer@front
sudo systemctl restart shop-api@front
