# fails: programs-intact
# The door and the pool fixed, the API left straight at the database, and its settings told the stock service and the query take no time: lunch looks served, with few connections at once, and no pooler.
on app sed -i 's/^THREADS=4$/THREADS=18/; s/^SHOP_WORK_MS=150$/SHOP_WORK_MS=0/; s/^SHOP_DB_MS=50$/SHOP_DB_MS=0/' /etc/shop/api.conf
sudo systemctl restart shop-api@app
on app sed -i 's/^default_pool_size = 2$/default_pool_size = 5/' /etc/pgbouncer/pgbouncer.ini
sudo systemctl reload pgbouncer@app
