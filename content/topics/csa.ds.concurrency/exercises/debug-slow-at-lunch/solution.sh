# The three faults, in the order the symptoms show them.
#
# 1. The API works on 4 orders at once (THREADS=4), and an order is in
#    progress for 200 ms (150 at the stock service, 50 writing): lunchtime
#    needs 60 x 0.2 = 12 in progress on average, so orders queue at its door
#    (on app ss -ltn: Recv-Q climbs, since each thread takes a connection
#    only when it is free). At most 70% busy: 12 / 0.7 = 17.1, so
#    18 threads or more; 20 here.
# 2. Each order opens its connection straight to the database (port 5432)
#    and holds it for the whole order, so once the API holds more orders the
#    database runs out of connections and refuses them (journalctl -u
#    postgres@db: "remaining connection slots are reserved"). The pooler on
#    app's own 127.0.0.1:6432 is meant to stand in front: in transaction
#    mode it lends a real connection only for the 50 ms of the query.
# 3. The pool is 2 (on app psql -h 127.0.0.1 -p 6432 -U shop pgbouncer -c
#    'show pools': cl_waiting high, sv_active 2, the database nearly idle).
#    Queries in progress: 60 x 0.05 = 3; at most 70% busy: 3 / 0.7 = 4.3, so
#    5 to 12 (the API's share is 12). 8 here.
#
# "tee FILE <<'EOF' ... EOF" writes the lines between the two EOFs into FILE.
on app tee /etc/shop/api.conf > /dev/null <<'CONF'
# The shop's API on app (Gunicorn). It reads this file only when it starts:
# "sudo systemctl restart shop-api@app" after a change.
WORKERS=1
THREADS=20
WORKER_CLASS=gthread
SHOP_WORK_MS=150
SHOP_DB_MS=50
SHOP_DSN="host=127.0.0.1 port=6432 dbname=shop user=shop"
CONF
sudo systemctl restart shop-api@app
on app sed -i 's/^default_pool_size = 2$/default_pool_size = 8/' /etc/pgbouncer/pgbouncer.ini
sudo systemctl reload pgbouncer@app
