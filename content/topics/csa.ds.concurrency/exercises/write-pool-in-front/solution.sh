# Put the pooler in front of the database.
#
# An order holds a real connection only while its query runs, if the
# pooler lends connections a transaction at a time: pool_mode = transaction.
# Queries in progress: 100 a second x 0.05 s = 5. At most 70% busy:
# 5 / 0.7 = 7.1, so a pool of 8 or more, and at most the API's 12. 10 here.
#
# "tee -a FILE <<'EOF' ... EOF" adds the lines between the two EOFs at the
# end of FILE.
on api tee -a /etc/pgbouncer/pgbouncer.ini > /dev/null <<'CONF'
pool_mode = transaction
default_pool_size = 10
CONF
sudo systemctl reload pgbouncer@api
# The API asks the pooler (127.0.0.1, port 6432) instead of the database.
on api sed -i 's/host=10.0.1.20 port=5432/host=127.0.0.1 port=6432/' /etc/shop/api.conf
sudo systemctl restart shop-api@api
