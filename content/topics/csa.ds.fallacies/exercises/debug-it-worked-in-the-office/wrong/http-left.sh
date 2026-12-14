# fails: nothing-readable
# The name and one request for all items, but still plain HTTP: the sync
# finishes, and the provider's router can read the token.
on wh sed -i 's/^server=.*/server=stock.shop.test/; s/^mode=.*/mode=batch/' /etc/shop/sync.conf
printf 'topology the old address in the settings is refused since the move\nlatency each call pays two round trips of 80 ms across the provider\nsecure the token crosses the provider in plain text on port 8080\n' >> ~/findings.txt
