# fails: backlog-bounded-not-lost
on mq nats consumer edit ORDERS charge --wait 6s --force
on pay3 sed -i 's/^IDEMPOTENCY_KEY=.*/IDEMPOTENCY_KEY=order/' /etc/shop/worker.conf
sudo systemctl restart shop-worker@pay3
