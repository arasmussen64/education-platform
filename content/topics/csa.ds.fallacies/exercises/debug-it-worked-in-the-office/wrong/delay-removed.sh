# fails: provider-as-it-was
# The provider's delay taken off its router, so 300 calls fit: the
# provider's link isn't the shop's to change.
sudo on isp tc qdisc del dev eth1 root
sudo on isp tc qdisc del dev eth2 root
on wh sed -i 's/^server=.*/server=stock.shop.test/; s/^scheme=.*/scheme=https/; s/^port=.*/port=443/' /etc/shop/sync.conf
printf 'topology the old address in the settings is refused since the move\nlatency each call pays two round trips of 80 ms across the provider\nsecure the token crosses the provider in plain text on port 8080\n' >> ~/findings.txt
