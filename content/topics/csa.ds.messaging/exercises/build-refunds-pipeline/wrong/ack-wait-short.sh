# fails: resent-later-paid-once
# A 1 s acknowledgement wait, shorter than the work: every refund is handed to
# the other worker while the first is still on it, and gets two or three receipts.
# The refunds stream: kept on disk; a work queue, so each refund is removed
# once a worker acknowledges it; at most 200 waiting, and when it's full a
# new refund is refused (discard new) rather than an old one thrown away;
# and a resend with the same message id within 2 minutes is stored once
# (the duplicate window).
on mq nats stream add REFUNDS --subjects 'refunds.>' --storage file --retention work \
  --max-msgs 200 --discard new --dupe-window 2m --replicas 1 --defaults
# Where the broker's "gave up on this one" notices go, kept on disk: every
# notice for the REFUNDS stream's consumers.
on mq nats stream add DEAD-REFUNDS --subjects '$JS.EVENT.ADVISORY.CONSUMER.MAX_DELIVERIES.REFUNDS.*' \
  --storage file --replicas 1 --defaults
# The workers' consumer: a refund not acknowledged within 6 s (the work
# takes about 2) is offered again; after 4 tries the broker gives up on it
# and says so.
on mq nats consumer add REFUNDS refund --pull --ack explicit --deliver all --replay instant \
  --wait 1s --max-deliver 4 --max-pending 1000 --filter '' --defaults
# The refund's own id is the bank's idempotency key, the same in every copy.
sudo sed -i 's/^IDEMPOTENCY_KEY=.*/IDEMPOTENCY_KEY=refund/' /etc/shop/worker.conf
sudo systemctl restart shop-worker@ref1 shop-worker@ref2
