# fails: crash-picked-up
# A 12 s wait: a dead worker's order is taken up again about 11 s after it
# died, later than the 10 s the rules ask for.
on mq nats consumer edit ORDERS charge --wait 12s --force
on pay3 sed -i 's/^IDEMPOTENCY_KEY=.*/IDEMPOTENCY_KEY=order/' /etc/shop/worker.conf
sudo systemctl restart shop-worker@pay3
on mq nats stream edit ORDERS --discard new --force
