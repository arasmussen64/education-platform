# The shop's pair (csa.ds.replication's worked example): db1 leads and db2,
# 150 ms away, follows it asynchronously; the order desk on app places 100
# orders a second. The first two lines are the same in all of this topic's
# labs, so Docker builds them once.
FROM lab-base-ds
COPY scenery/ /usr/local/share/replication/
RUN bash /usr/local/share/replication/install
COPY story /usr/local/lib/dslab/replication.story
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && for m in db1 db2; do printf 'host shop shop 10.0.1.0/24 scram-sha-256\nhost replication replicator 10.0.2.0/30 scram-sha-256\n' >> /etc/netns/$m/postgresql/16/main/pg_hba.conf; done \
 && /usr/local/lib/dslab/repl-build seed db1 \
 && /usr/local/lib/dslab/repl-build standby db2 db1 10.0.2.1 \
 && systemctl enable orders@app \
 && chmod 600 /usr/local/lib/dslab/replication.story \
 && netlab seal /etc/netlab/topology /etc/netns/app/shop/orders.conf /usr/local/bin/orders /etc/systemd/system/orders@.service /usr/local/lib/dslab/replication.story
