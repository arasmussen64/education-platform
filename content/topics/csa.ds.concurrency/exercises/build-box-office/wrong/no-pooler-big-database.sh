# fails: peak sizes
# No pooler: the API straight at the database, and the database told to take 300 connections.
on front tee /etc/shop/api.conf > /dev/null <<'CONF'
WORKERS=1
THREADS=18
WORKER_CLASS=gthread
SHOP_WORK_MS=100
SHOP_DB_MS=120
SHOP_DSN="host=10.0.1.20 port=5432 dbname=tickets user=tickets"
CONF
printf 'max_connections = 300\n' | on seats tee /etc/postgresql/16/main/conf.d/limits.conf > /dev/null
sudo systemctl restart postgres@seats
sudo systemctl reload pgbouncer@front
sudo systemctl restart shop-api@front
