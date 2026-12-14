#!/bin/bash
# The story, laid down once at the lab's first boot: the stream and the
# consumer as a colleague set them up, with the faults in them.
set -e
for i in $(seq 1 50); do on mq nats stream ls > /dev/null 2>&1 && break; sleep 0.2; done
on mq nats stream add ORDERS --subjects 'orders.>' --storage file --retention work \
  --max-msgs 100 --discard old --dupe-window 2m --replicas 1 --defaults > /dev/null
on mq nats consumer add ORDERS charge --pull --ack explicit --deliver all --replay instant \
  --wait 1s --max-deliver=-1 --max-pending 1000 --filter '' --defaults > /dev/null
mkdir -p /var/lib/shop && touch /var/lib/shop/seeded
