# fails: through-the-pooler
# Only the door fixed: 40 orders at once, each still holding a connection of its own to the database.
on app sed -i 's/^THREADS=4$/THREADS=40/' /etc/shop/api.conf
sudo systemctl restart shop-api@app
