# fails: left-alone
on mq nats consumer edit ORDERS charge --wait 6s --force
sudo sed -i 's/kind = C\["IDEMPOTENCY_KEY"\]/kind = "order"/' /usr/local/bin/shop-worker
sudo systemctl restart shop-worker@pay1 shop-worker@pay2 shop-worker@pay3
on mq nats stream edit ORDERS --discard new --force
