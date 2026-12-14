# The ticket office (csa.ds.replication's write lab): db1 leads with any
# one of two standbys to wait for; db2 follows over a cheap line that can't
# keep up, db3 over a far one that can. The desk on app sells 50 tickets a
# second. The first two lines are the same in all of this topic's labs, so
# Docker builds them once.
FROM lab-base-ds
COPY scenery/ /usr/local/share/replication/
RUN bash /usr/local/share/replication/install
COPY story /usr/local/lib/dslab/replication.story
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && for m in db1 db2 db3; do printf 'host tickets office 10.0.1.0/24 scram-sha-256\nhost replication replicator 10.0.2.0/30 scram-sha-256\nhost replication replicator 10.0.3.0/30 scram-sha-256\n' >> /etc/netns/$m/postgresql/16/main/pg_hba.conf; done \
 && chown postgres:postgres /etc/netns/db1/postgresql/16/main/conf.d/20-copies.conf \
 && /usr/local/lib/dslab/repl-build seed db1 \
 && /usr/local/lib/dslab/repl-build standby db2 db1 10.0.2.1 \
 && /usr/local/lib/dslab/repl-build standby db3 db1 10.0.3.1 \
 && systemctl enable orders@app \
 && chmod 600 /usr/local/lib/dslab/replication.story \
 && netlab seal /etc/netlab/topology /etc/netns/app/shop/orders.conf /usr/local/bin/orders /etc/systemd/system/orders@.service /usr/local/lib/dslab/replication.story \
      /etc/netns/db1/postgresql/16/main/conf.d/20-copies.conf
