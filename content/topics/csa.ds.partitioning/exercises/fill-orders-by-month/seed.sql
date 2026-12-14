-- The shop's orders and customers, as they stand before partitioning: plain
-- tables, made by arithmetic on the row number, so the checks can work out
-- every count and sum themselves. 120,000 orders over 2026, more each month
-- than the last; 20,000 customers, six in ten in GB.
CREATE TABLE customers (id integer PRIMARY KEY, email text NOT NULL, country text NOT NULL);
INSERT INTO customers
SELECT g, 'c' || g || '@example.test', (ARRAY['GB','GB','GB','GB','GB','GB','DE','FR','NL','IE'])[1 + g % 10]
FROM generate_series(1, 20000) g;
CREATE TABLE orders (id bigint NOT NULL, customer_id integer NOT NULL, placed_at timestamptz NOT NULL, total_pence integer NOT NULL);
INSERT INTO orders
SELECT g, 1 + (g * 7919) % 20000,
       timestamptz '2026-01-01 00:00:00+00' + (interval '1 second' * floor(31536000.0 * sqrt(g / 120000.0) - 1)),
       500 + (g * 37) % 9000
FROM generate_series(1, 120000) g;
CREATE INDEX orders_placed_at ON orders (placed_at);
ANALYZE;
