# fails: eighteen-at-once
# Pooler and pool right, and the API holds 14 orders at once: 86% busy at lunchtime.
on app sed -i 's/^THREADS=4$/THREADS=14/; s/port=5432/port=6432/; s/host=10.0.1.20/host=127.0.0.1/' /etc/shop/api.conf
on app sed -i 's/^default_pool_size = 2$/default_pool_size = 8/' /etc/pgbouncer/pgbouncer.ini
sudo systemctl reload pgbouncer@app
sudo systemctl restart shop-api@app
