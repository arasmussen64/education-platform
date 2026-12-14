#!/bin/bash
# The broker as the warehouse set it up, laid down once at the first boot.
set -e
. /usr/local/lib/dslab/dslib.sh
wait_until 100 nats_on mq stream ls
nats_on mq stream add STOCK --subjects 'stock.>' --storage file --retention work \
  --discard new --max-msgs 10000 --defaults > /dev/null
nats_on mq consumer add STOCK apply --pull --ack explicit --wait 6s --defaults > /dev/null
mkdir -p /var/lib/shop
touch /var/lib/shop/seeded
