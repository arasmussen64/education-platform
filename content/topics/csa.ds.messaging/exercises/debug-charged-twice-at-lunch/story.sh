#!/bin/bash
# The story, laid down once at the lab's first boot: the stream and the
# consumer as a colleague set them up.
set -e
. /usr/local/lib/dslab/dslib.sh
wait_until 100 nats_on mq stream ls
nats_on mq stream add ORDERS --subjects 'orders.>' --storage file --retention work \
  --max-msgs 100 --discard old --dupe-window 2m --replicas 1 --defaults > /dev/null
nats_on mq consumer add ORDERS charge --pull --ack explicit --deliver all --replay instant \
  --wait 1s --max-deliver=-1 --max-pending 1000 --filter '' --defaults > /dev/null
mkdir -p /var/lib/shop
touch /var/lib/shop/seeded
