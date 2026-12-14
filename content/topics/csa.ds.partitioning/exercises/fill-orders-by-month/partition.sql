-- The shop's two big tables, partitioned. Run it with:
--   on db psql -U postgres -d shop -f ~/partition.sql
-- It makes two new tables, orders_p and customers_p, cut into partitions,
-- and copies every row in from the old tables, orders and customers, which
-- it leaves as they are. Seven gaps are written ___ : replace each one.
-- Lines that start with two dashes, like this one, are comments.

-- Stop at the first error, and keep nothing from a run that stopped: the
-- whole file is one transaction (BEGIN ... COMMIT), so you can fix a gap and
-- run it again from the top.
\set ON_ERROR_STOP on
BEGIN;
DROP TABLE IF EXISTS orders_p, customers_p CASCADE;

-- ORDERS. Nearly every question about orders is about a month ("November's
-- takings"), and old months are archived together. So orders are cut by
-- ranges of placed_at, the time each order was placed: one partition for
-- each of the last three months, and one for everything else.
CREATE TABLE orders_p (LIKE orders) PARTITION BY ___ (placed_at);

-- Each month runs FROM its first moment TO the first moment of the next:
-- the FROM is in the partition, the TO is not.
CREATE TABLE orders_2026_10 PARTITION OF orders_p FOR VALUES FROM ('2026-10-01') TO ('2026-11-01');
CREATE TABLE orders_2026_11 PARTITION OF orders_p FOR VALUES FROM ('___') TO ('___');
CREATE TABLE orders_2026_12 PARTITION OF orders_p FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

-- orders_older takes every order that falls in no other partition: the
-- months before October, and anything dated later than December by mistake.
CREATE TABLE orders_older PARTITION OF orders_p ___;

INSERT INTO orders_p SELECT * FROM orders;

-- CUSTOMERS. A customer is looked up by their id, one at a time, all day.
-- There are only five countries, and six customers in ten are in GB.
-- So customers are cut into four even parts by a hash of one column.
CREATE TABLE customers_p (LIKE customers) PARTITION BY HASH (___);

CREATE TABLE customers_p0 PARTITION OF customers_p FOR VALUES WITH (MODULUS 4, REMAINDER 0);
CREATE TABLE customers_p1 PARTITION OF customers_p FOR VALUES WITH (MODULUS ___, REMAINDER 1);
CREATE TABLE customers_p2 PARTITION OF customers_p FOR VALUES WITH (MODULUS 4, REMAINDER 2);
CREATE TABLE customers_p3 PARTITION OF customers_p FOR VALUES WITH (MODULUS 4, REMAINDER ___);

INSERT INTO customers_p SELECT * FROM customers;

ANALYZE orders_p, customers_p;
COMMIT;

-- What went where: each partition and how many rows it holds.
SELECT tableoid::regclass AS partition, count(*) AS rows FROM orders_p GROUP BY 1 ORDER BY 1;
SELECT tableoid::regclass AS partition, count(*) AS rows FROM customers_p GROUP BY 1 ORDER BY 1;
