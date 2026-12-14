CREATE ROLE catalog LOGIN;
CREATE DATABASE shop OWNER catalog;
\c shop
CREATE TABLE products (id int PRIMARY KEY, name text NOT NULL, price numeric(8,2) NOT NULL, description text NOT NULL);
INSERT INTO products SELECT i, 'Product ' || i, (5 + (i * 37) % 200) + 0.99, repeat('Sturdy, useful, and made to last. ', 20) FROM generate_series(1, 10000) AS i;
ALTER TABLE products OWNER TO catalog;
