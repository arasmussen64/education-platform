# fails: in-order-in-parallel
# Two partitions: in order, but one worker never gets anything.
# Order per product, with all three workers busy: give each product a
# partition by a hash of its name, and one worker for each partition, taking
# one update at a time. First the mapping, in the broker's own file: a
# message published on stock.kettle is stored as stock.N.kettle, where N (0,
# 1 or 2) comes from a hash of the product's name, so one product always
# gets the same N. (tee -a adds the lines up to END to the end of the file;
# in the lab you'd use on mq nano /etc/nats/nats.conf.)
on mq tee -a /etc/nats/nats.conf > /dev/null <<'END'
mappings {
  "stock.*": "stock.{{partition(2,1)}}.{{wildcard(1)}}"
}
END
sudo systemctl reload nats@mq
# A work-queue stream gives each message to one consumer only, so its
# consumers can't overlap: the old consumer goes, and three new ones each
# take one partition's subjects.
on mq nats consumer rm STOCK apply -f
on mq nats consumer add STOCK part0 --pull --ack explicit --wait 6s --filter 'stock.0.>' --defaults
on mq nats consumer add STOCK part1 --pull --ack explicit --wait 6s --filter 'stock.1.>' --defaults
on mq nats consumer add STOCK part2 --pull --ack explicit --wait 6s --filter 'stock.2.>' --defaults
# Each worker takes one partition. A worker takes one update at a time, so
# the updates of one partition, and so of one product, are applied in order.
on st1 sed -i 's/^CONSUMER=.*/CONSUMER=part0/' /etc/shop/worker.conf
on st2 sed -i 's/^CONSUMER=.*/CONSUMER=part1/' /etc/shop/worker.conf
on st3 sed -i 's/^CONSUMER=.*/CONSUMER=part2/' /etc/shop/worker.conf
sudo systemctl restart shop-worker@st1 shop-worker@st2 shop-worker@st3
