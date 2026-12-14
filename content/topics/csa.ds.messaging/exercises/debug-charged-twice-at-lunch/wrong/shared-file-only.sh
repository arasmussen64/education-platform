# fails: resent-order-not-charged
# Edits the shared settings file; pay3's own copy still wins on pay3.
on mq nats consumer edit ORDERS charge --wait 6s --force
sudo sed -i 's/^IDEMPOTENCY_KEY=.*/IDEMPOTENCY_KEY=order/' /etc/shop/worker.conf
sudo systemctl restart shop-worker@pay1 shop-worker@pay2 shop-worker@pay3
on mq nats stream edit ORDERS --discard new --force
