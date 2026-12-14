# fails: orders-by-range
# Orders cut by a list of values of placed_at: PostgreSQL refuses a FROM ... TO bound for a list, so nothing is made.
sed -i \
  -e "s/PARTITION BY ___ (placed_at)/PARTITION BY LIST (placed_at)/" \
  -e "s/FROM ('___') TO ('___')/FROM ('2026-11-01') TO ('2026-12-01')/" \
  -e "s/PARTITION OF orders_p ___;/PARTITION OF orders_p DEFAULT;/" \
  -e "s/PARTITION BY HASH (___)/PARTITION BY HASH (id)/" \
  -e "s/MODULUS ___, REMAINDER 1/MODULUS 4, REMAINDER 1/" \
  -e "s/MODULUS 4, REMAINDER ___/MODULUS 4, REMAINDER 3/" \
  ~/partition.sql
on db psql -U postgres -d shop -f ~/partition.sql || true
