# fails: crash-picked-up
# The receipt made instant in every worker's settings instead of a longer
# wait: each order is done inside the 1 s wait, but the receipt's time is
# the shop's, and a worker that dies mid-order can't be caught at it.
sudo sed -i 's/^RECEIPT_SECONDS=.*/RECEIPT_SECONDS=0/' /etc/shop/worker.conf
on pay3 sed -i -e 's/^RECEIPT_SECONDS=.*/RECEIPT_SECONDS=0/' -e 's/^IDEMPOTENCY_KEY=.*/IDEMPOTENCY_KEY=order/' /etc/shop/worker.conf
sudo systemctl restart shop-worker@pay1 shop-worker@pay2 shop-worker@pay3
on mq nats stream edit ORDERS --discard new --force
