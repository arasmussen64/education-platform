# fails: key-is-order
# The file says order, but the workers read it only when they start.
# (First wait until each worker has started and read its file, as a
# learner's edit would come long after the lab's boot.)
for m in pay1 pay2 pay3; do until journalctl -u shop-worker@$m -o cat | grep -q taking; do sleep 0.5; done; done
sudo sed -i 's/^IDEMPOTENCY_KEY=.*/IDEMPOTENCY_KEY=order/' /etc/shop/worker.conf
