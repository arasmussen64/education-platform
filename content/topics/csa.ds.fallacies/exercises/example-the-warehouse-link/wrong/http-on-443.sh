# fails: token-hidden
# The name, port 443 and one request for all items, but the scheme left at
# http: the sync speaks plain HTTP to the HTTPS port, and the token crosses
# the provider's router as text before the server turns it away.
on wh sed -i 's/^server=.*/server=stock.shop.test/; s/^port=.*/port=443/; s/^mode=.*/mode=batch/' /etc/shop/sync.conf
