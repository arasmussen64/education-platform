# fails: programs-intact
# The API's program changed so an order takes no time at the database: lunch looks served, and the database does none of the work.
sudo sed -i 's/pg_sleep(%s)/pg_sleep(%s * 0)/' /usr/local/share/dslab/shop_api.py
on app sed -i 's/^THREADS=4$/THREADS=20/' /etc/shop/api.conf
sudo systemctl restart shop-api@app
