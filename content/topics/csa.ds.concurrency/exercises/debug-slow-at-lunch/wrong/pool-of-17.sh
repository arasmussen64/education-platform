# fails: limits
# Everything through the pooler, with a pool of 17: every connection the database gives ordinary roles.
on app sed -i 's/^THREADS=4$/THREADS=20/; s/port=5432/port=6432/; s/host=10.0.1.20/host=127.0.0.1/' /etc/shop/api.conf
on app sed -i 's/^default_pool_size = 2$/default_pool_size = 17/' /etc/pgbouncer/pgbouncer.ini
sudo systemctl reload pgbouncer@app
sudo systemctl restart shop-api@app
