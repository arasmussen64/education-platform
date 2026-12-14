# fails: sizes
# The pooler used with its default pool of 20: more than the API's share of 17.
on front tee /etc/shop/api.conf > /dev/null <<'CONF'
WORKERS=1
THREADS=18
WORKER_CLASS=gthread
SHOP_WORK_MS=100
SHOP_DB_MS=120
SHOP_DSN="host=127.0.0.1 port=6432 dbname=tickets user=tickets"
CONF
printf 'max_connections = 25\n' | on seats tee /etc/postgresql/16/main/conf.d/limits.conf > /dev/null
sudo systemctl restart postgres@seats
sudo systemctl reload pgbouncer@front
sudo systemctl restart shop-api@front
