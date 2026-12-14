# The reference: the seven gaps filled, then the file run and the two plans
# read. In the lab you would type each answer in nano; here sed does it, one
# -e "s/OLD/NEW/" for each gap, swapping the text with the gap for the text
# with the answer.
sed -i \
  -e "s/PARTITION BY ___ (placed_at)/PARTITION BY RANGE (placed_at)/" \
  -e "s/FROM ('___') TO ('___')/FROM ('2026-11-01') TO ('2026-12-01')/" \
  -e "s/PARTITION OF orders_p ___;/PARTITION OF orders_p DEFAULT;/" \
  -e "s/PARTITION BY HASH (___)/PARTITION BY HASH (id)/" \
  -e "s/MODULUS ___, REMAINDER 1/MODULUS 4, REMAINDER 1/" \
  -e "s/MODULUS 4, REMAINDER ___/MODULUS 4, REMAINDER 3/" \
  ~/partition.sql
on db psql -U postgres -d shop -f ~/partition.sql
on db psql -U postgres -d shop -c "EXPLAIN SELECT sum(total_pence) FROM orders_p WHERE placed_at >= '2026-11-01' AND placed_at < '2026-12-01'"
on db psql -U postgres -d shop -c "EXPLAIN SELECT sum(total_pence) FROM orders_p WHERE customer_id = 42"
on db psql -U postgres -d shop -c "EXPLAIN SELECT * FROM customers_p WHERE id = 4242"
