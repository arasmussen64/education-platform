# fails: limits
# The pool set to 8 on the pooler's console only: its file still says 2, and the next start reads the file.
on app sed -i 's/^THREADS=4$/THREADS=20/; s/port=5432/port=6432/; s/host=10.0.1.20/host=127.0.0.1/' /etc/shop/api.conf
sudo systemctl restart shop-api@app
on app psql -X -h 127.0.0.1 -p 6432 -U shop pgbouncer -c 'set default_pool_size = 8' > /dev/null
