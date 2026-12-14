# fails: pool-settings
# The pool set on the pooler's console only: the file still gives the defaults, which the next start reads.
on api sed -i 's/host=10.0.1.20 port=5432/host=127.0.0.1 port=6432/' /etc/shop/api.conf
sudo systemctl restart shop-api@api
on api psql -X -h 127.0.0.1 -p 6432 -U shop pgbouncer -c 'set pool_mode = transaction' -c 'set default_pool_size = 10' > /dev/null
