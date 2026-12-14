# Fill in orders by month (csa.ds.partitioning's fill-in): one database
# machine with the shop's orders and customers in plain tables, and the
# learner's file of table definitions with seven gaps.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY seed.sql /tmp/seed.sql
COPY partition.sql /tmp/partition.sql
RUN install -o learner -g learner -m 644 /tmp/partition.sql /home/learner/partition.sql \
 && install -d -m 755 /usr/local/lib/lab \
 && install -m 644 /tmp/partition.sql /usr/local/lib/lab/partition.sql \
 && rm /tmp/partition.sql \
 && netlab enable \
 && printf 'CREATE DATABASE shop;\n' | ds-pg sql db \
 && ds-pg sql db shop < /tmp/seed.sql \
 && rm /tmp/seed.sql \
 && netlab seal /etc/netlab/topology /usr/local/lib/lab/partition.sql
