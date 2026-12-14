# The three faults:
# 1. The consumer waited 1 s for an acknowledgement, but a charge and its
#    receipt take 2 to 3 s, so the message broker offered every order again
#    while a worker was still busy with it: a second receipt, and a second
#    charge when the second worker's key didn't match. Wait longer than the
#    work takes, and short enough that a dead worker's order comes back soon.
# 2. pay3 has its own settings file, which sends the delivery's number as
#    the idempotency key: a redelivery or a resent order gets a new key, so
#    the bank charges it again. The order's own id is the same every time.
# 3. The stream kept at most 100 orders by throwing the oldest away (discard
#    old): at the lunchtime rush, waiting orders vanished uncharged. Discard
#    new refuses the checkout instead, which can tell the customer.
on mq nats consumer edit ORDERS charge --wait 6s --force
on pay3 sed -i 's/^IDEMPOTENCY_KEY=.*/IDEMPOTENCY_KEY=order/' /etc/shop/worker.conf
sudo systemctl restart shop-worker@pay3
on mq nats stream edit ORDERS --discard new --force
