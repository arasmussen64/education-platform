# fails: key-is-order
# The delivery's number changes with every redelivery, so a repeat looks new.
sudo sed -i 's/^IDEMPOTENCY_KEY=.*/IDEMPOTENCY_KEY=delivery/' /etc/shop/worker.conf
sudo systemctl restart shop-worker@pay1 shop-worker@pay2 shop-worker@pay3
