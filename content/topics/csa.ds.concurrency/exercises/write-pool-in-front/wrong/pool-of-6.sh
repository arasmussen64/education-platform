# fails: pool-settings
# A pool of 6: 5 queries in progress on 6 connections is 83% busy.
printf 'pool_mode = transaction\ndefault_pool_size = 6\n' | on api tee -a /etc/pgbouncer/pgbouncer.ini > /dev/null
sudo systemctl reload pgbouncer@api
on api sed -i 's/host=10.0.1.20 port=5432/host=127.0.0.1 port=6432/' /etc/shop/api.conf
sudo systemctl restart shop-api@api
