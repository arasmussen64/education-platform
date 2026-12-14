# fails: in-order-in-parallel
# One update in flight at a time across the whole stream: in order, but the
# three workers take turns instead of working together.
on mq nats consumer edit STOCK apply --max-pending 1 --force
