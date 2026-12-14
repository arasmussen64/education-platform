# fails: orders-answered
# The pooler set up right, and the API still opens its connections straight to the database.
printf 'pool_mode = transaction\ndefault_pool_size = 10\n' | on api tee -a /etc/pgbouncer/pgbouncer.ini > /dev/null
sudo systemctl reload pgbouncer@api
