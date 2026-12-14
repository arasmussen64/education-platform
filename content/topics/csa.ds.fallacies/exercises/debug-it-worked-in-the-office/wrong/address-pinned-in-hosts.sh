# fails: follows-the-next-move
# The name in the settings, but pinned to today's address in the hosts file:
# the next move is missed just the same.
echo '10.20.0.12 stock.shop.test' | on wh tee -a /etc/hosts > /dev/null
on wh sed -i 's/^server=.*/server=stock.shop.test/; s/^scheme=.*/scheme=https/; s/^port=.*/port=443/; s/^mode=.*/mode=batch/' /etc/shop/sync.conf
printf 'topology the old address in the settings is refused since the move\nlatency each call pays two round trips of 80 ms across the provider\nsecure the token crosses the provider in plain text on port 8080\n' >> ~/findings.txt
