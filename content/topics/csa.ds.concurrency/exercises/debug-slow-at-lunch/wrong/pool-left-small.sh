# fails: lunch-served
# The door and the pooler fixed, and the pool left at 2: three queries in progress on average need more.
on app sed -i 's/^THREADS=4$/THREADS=20/; s/port=5432/port=6432/; s/host=10.0.1.20/host=127.0.0.1/' /etc/shop/api.conf
sudo systemctl restart shop-api@app
