# fails: crash-picked-up
# No second delivery, so no second receipt: but an order whose worker dies is lost.
on mq nats consumer edit ORDERS charge --max-deliver 1 --force
on pay3 sed -i 's/^IDEMPOTENCY_KEY=.*/IDEMPOTENCY_KEY=order/' /etc/shop/worker.conf
sudo systemctl restart shop-worker@pay3
on mq nats stream edit ORDERS --discard new --force
