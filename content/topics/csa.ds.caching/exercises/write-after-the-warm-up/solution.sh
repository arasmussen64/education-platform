#!/bin/bash
# Each product is read from the database at most once in 120 seconds, so
# the TTL is at least 120; no copy may be older than 150, so TTL plus its
# jitter is at most 150: 120 plus up to 25% (30 s). Expiries then spread over
# 31 seconds, about 3% of the products in each, under the twentieth (5%)
# allowed. Deleting on a write stays.
# "tee FILE <<'CONF'" writes the lines up to CONF into FILE on that machine,
# as you would by typing them into nano.
on api tee /etc/shop/catalog.conf > /dev/null <<'CONF'
CACHE=on
TTL=120
TTL_JITTER=25
ON_WRITE=delete
CONF
sudo systemctl restart catalog@api
shop-admin warm
