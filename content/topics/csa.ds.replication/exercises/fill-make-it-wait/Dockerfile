# The shop's pair again (csa.ds.replication's fill-in): db1 leads and db2,
# 150 ms away, is its standby, set up from two files with a gap each: db1's
# conf.d/20-copies.conf (which standby a commit waits for) and db2's
# conf.d/30-follow.conf (the slot it reads). As delivered, db2 asks for a
# slot that doesn't exist and db1 waits for a standby that doesn't, so
# every order waits. The first two lines are the same in all of this
# topic's labs, so Docker builds them once.
FROM lab-base-ds
COPY scenery/ /usr/local/share/replication/
RUN bash /usr/local/share/replication/install
COPY story /usr/local/lib/dslab/replication.story
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && for m in db1 db2; do printf 'host shop shop 10.0.1.0/24 scram-sha-256\nhost replication replicator 10.0.2.0/30 scram-sha-256\n' >> /etc/netns/$m/postgresql/16/main/pg_hba.conf; done \
 && chown postgres:postgres /etc/netns/db1/postgresql/16/main/conf.d/20-copies.conf /etc/netns/db2/postgresql/16/main/conf.d/30-follow.conf \
 && /usr/local/lib/dslab/repl-build seed db1 \
 && /usr/local/lib/dslab/repl-build standby db2 db1 - \
 && systemctl enable orders@app \
 && chmod 600 /usr/local/lib/dslab/replication.story \
 && netlab seal /etc/netlab/topology /etc/netns/app/shop/orders.conf /usr/local/bin/orders /etc/systemd/system/orders@.service /usr/local/lib/dslab/replication.story
