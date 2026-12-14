# The shop's pair, synchronous (csa.ds.replication's review lab): db1 waits
# for db2, 150 ms away, before it confirms an order. The fault: db2's
# database was stopped for maintenance last night, and switched off at
# boot, and never started again. The first two lines are the same in all
# of this topic's labs, so Docker builds them once.
FROM lab-base-ds
COPY scenery/ /usr/local/share/replication/
RUN bash /usr/local/share/replication/install
COPY story /usr/local/lib/dslab/replication.story
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && for m in db1 db2; do printf 'host shop shop 10.0.1.0/24 scram-sha-256\nhost replication replicator 10.0.2.0/30 scram-sha-256\n' >> /etc/netns/$m/postgresql/16/main/pg_hba.conf; done \
 && chown postgres:postgres /etc/netns/db1/postgresql/16/main/conf.d/20-copies.conf \
 && /usr/local/lib/dslab/repl-build seed db1 \
 && /usr/local/lib/dslab/repl-build standby db2 db1 10.0.2.1 \
 && systemctl disable postgres@db2 \
 && systemctl enable orders@app \
 && chmod 600 /usr/local/lib/dslab/replication.story \
 && netlab seal /etc/netlab/topology /etc/netns/app/shop/orders.conf /usr/local/bin/orders /etc/systemd/system/orders@.service /usr/local/lib/dslab/replication.story \
      /etc/netns/db1/postgresql/16/main/conf.d/20-copies.conf
