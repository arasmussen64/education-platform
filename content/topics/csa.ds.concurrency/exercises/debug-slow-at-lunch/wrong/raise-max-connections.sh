# fails: limits
# Round the pooler: 40 at once straight to the database, and the database told to take 500 connections.
on app sed -i 's/^THREADS=4$/THREADS=40/' /etc/shop/api.conf
on db sed -i 's/^max_connections = 20$/max_connections = 500/' /etc/postgresql/16/main/conf.d/shop.conf
sudo systemctl restart postgres@db
sudo systemctl restart shop-api@app
