# fails: two-workers
# The file says two workers, and the API was never restarted, so it still runs one.
on api sed -i 's/^WORKERS=1$/WORKERS=2/' /etc/shop/api.conf
