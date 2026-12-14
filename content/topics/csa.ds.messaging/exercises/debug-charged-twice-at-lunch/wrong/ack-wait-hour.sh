# fails: crash-picked-up
on mq nats consumer edit ORDERS charge --wait 1h --force
on pay3 sed -i 's/^IDEMPOTENCY_KEY=.*/IDEMPOTENCY_KEY=order/' /etc/shop/worker.conf
sudo systemctl restart shop-worker@pay3
on mq nats stream edit ORDERS --discard new --force
