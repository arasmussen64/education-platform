# fails: burst
# The API holds 400 at once, and the pooler keeps its default of 100 clients: the burst is refused at the pooler.
on front tee /etc/shop/api.conf > /dev/null <<'CONF'
WORKERS=1
THREADS=400
WORKER_CLASS=gthread
SHOP_WORK_MS=100
SHOP_DB_MS=120
SHOP_DSN="host=127.0.0.1 port=6432 dbname=tickets user=tickets"
CONF
printf 'pool_mode = transaction\ndefault_pool_size = 12\n' | on front tee -a /etc/pgbouncer/pgbouncer.ini > /dev/null
printf 'max_connections = 25\n' | on seats tee /etc/postgresql/16/main/conf.d/limits.conf > /dev/null
sudo systemctl restart postgres@seats
sudo systemctl reload pgbouncer@front
sudo systemctl restart shop-api@front
