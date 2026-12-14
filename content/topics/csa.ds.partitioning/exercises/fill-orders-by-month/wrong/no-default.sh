# fails: months-meet
# orders_older given a range up to October instead of taking everything else: an order dated 2027 by mistake would have nowhere to go.
sed -i \
  -e "s/PARTITION BY ___ (placed_at)/PARTITION BY RANGE (placed_at)/" \
  -e "s/FROM ('___') TO ('___')/FROM ('2026-11-01') TO ('2026-12-01')/" \
  -e "s/PARTITION OF orders_p ___;/PARTITION OF orders_p FOR VALUES FROM (MINVALUE) TO ('2026-10-01');/" \
  -e "s/PARTITION BY HASH (___)/PARTITION BY HASH (id)/" \
  -e "s/MODULUS ___, REMAINDER 1/MODULUS 4, REMAINDER 1/" \
  -e "s/MODULUS 4, REMAINDER ___/MODULUS 4, REMAINDER 3/" \
  ~/partition.sql
on db psql -U postgres -d shop -f ~/partition.sql || true
