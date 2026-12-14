# fails: sizes
# A pool of 12 in session mode: each sale holds a real connection for all its 220 ms, 11 in progress, 92% busy.
on front tee /etc/shop/api.conf > /dev/null <<'CONF'
WORKERS=1
THREADS=18
WORKER_CLASS=gthread
SHOP_WORK_MS=100
SHOP_DB_MS=120
SHOP_DSN="host=127.0.0.1 port=6432 dbname=tickets user=tickets"
CONF
printf 'pool_mode = session\ndefault_pool_size = 12\n' | on front tee -a /etc/pgbouncer/pgbouncer.ini > /dev/null
printf 'max_connections = 25\n' | on seats tee /etc/postgresql/16/main/conf.d/limits.conf > /dev/null
sudo systemctl restart postgres@seats
sudo systemctl reload pgbouncer@front
sudo systemctl restart shop-api@front
