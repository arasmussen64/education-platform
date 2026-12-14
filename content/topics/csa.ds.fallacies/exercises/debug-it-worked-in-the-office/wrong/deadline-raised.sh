# fails: rules-kept
# One request an item, with the deadline raised until 300 of them fit.
on wh sed -i 's/^server=.*/server=stock.shop.test/; s/^scheme=.*/scheme=https/; s/^port=.*/port=443/; s/^deadline=.*/deadline=120/' /etc/shop/sync.conf
printf 'topology the old address in the settings is refused since the move\nlatency each call pays two round trips of 80 ms across the provider\nsecure the token crosses the provider in plain text on port 8080\n' >> ~/findings.txt
