# fails: resent-order-not-charged
on mq nats consumer edit ORDERS charge --wait 6s --force
on pay3 sed -i 's/^IDEMPOTENCY_KEY=.*/IDEMPOTENCY_KEY=message/' /etc/shop/worker.conf
sudo systemctl restart shop-worker@pay3
on mq nats stream edit ORDERS --discard new --force
