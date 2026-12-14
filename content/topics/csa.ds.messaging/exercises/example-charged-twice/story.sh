#!/bin/bash
# The broker as the shop set it up, laid down once at the lab's first boot.
set -e
. /usr/local/lib/dslab/dslib.sh
wait_until 100 nats_on mq stream ls
nats_on mq stream add ORDERS --subjects 'orders.>' --storage file --retention work \
  --max-msgs 100 --discard new --dupe-window 10s --defaults > /dev/null
nats_on mq consumer add ORDERS charge --pull --ack explicit --wait 6s --max-deliver=-1 \
  --defaults > /dev/null
mkdir -p /var/lib/shop
touch /var/lib/shop/seeded
