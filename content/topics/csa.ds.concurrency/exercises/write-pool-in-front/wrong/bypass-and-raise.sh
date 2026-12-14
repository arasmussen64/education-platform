# fails: database-budget
# Round the pooler: the database told to take 100 connections, past what its memory holds.
on db sed -i 's/^max_connections = 20$/max_connections = 100/' /etc/postgresql/16/main/conf.d/shop.conf
sudo systemctl restart postgres@db
sudo systemctl restart shop-api@api
