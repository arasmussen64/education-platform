# fails: pool-settings
# The pool sized, and the pool mode left at its default, session: each order holds a real connection for all its 150 ms.
printf 'default_pool_size = 10\n' | on api tee -a /etc/pgbouncer/pgbouncer.ini > /dev/null
sudo systemctl reload pgbouncer@api
on api sed -i 's/host=10.0.1.20 port=5432/host=127.0.0.1 port=6432/' /etc/shop/api.conf
sudo systemctl restart shop-api@api
