# The shop's drill (csa.ds.replication's debug): db1 leads, db2 (another
# region) is its synchronous standby and db3 (same building) the reports
# team's copy, each through a slot of its own name. Three faults, planted
# as the story's history: the shop's role skips the wait, a retired
# standby's slot holds db1's log, and db1's access file names db3 by an
# old address, so db3 can't follow. The first two lines are the same in
# all of this topic's labs, so Docker builds them once.
FROM lab-base-ds
COPY scenery/ /usr/local/share/replication/
RUN bash /usr/local/share/replication/install
COPY story /usr/local/lib/dslab/replication.story
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY --chmod=600 faults.sql /usr/local/share/dslab/drill-faults.sql
RUN netlab enable \
 && printf 'host shop shop 10.0.1.0/24 scram-sha-256\nhost replication replicator 10.0.2.2/32 scram-sha-256\n# The reports copy, moved to the new rack (change 4471)\nhost replication replicator 10.0.1.3/32 scram-sha-256\n' >> /etc/netns/db1/postgresql/16/main/pg_hba.conf \
 && for m in db2 db3; do printf 'host shop shop 10.0.1.0/24 scram-sha-256\n' >> /etc/netns/$m/postgresql/16/main/pg_hba.conf; done \
 && chown postgres:postgres /etc/netns/db1/postgresql/16/main/conf.d/20-copies.conf \
 && /usr/local/lib/dslab/repl-build seed db1 \
 && /usr/local/lib/dslab/repl-build sql db1 < /usr/local/share/dslab/drill-faults.sql \
 && /usr/local/lib/dslab/repl-build standby db2 db1 10.0.2.1 \
 && /usr/local/lib/dslab/repl-build standby db3 db1 10.0.1.10 \
 && for m in db2 db3; do printf 'This standby was copied from db1 when the shop set it up.\n' > /var/lib/netlab/machines/$m/var/lib/postgresql/16/main/lab-origin; done \
 && systemctl enable orders@app \
 && chmod 600 /usr/local/lib/dslab/replication.story \
 && netlab seal /etc/netlab/topology /etc/netns/app/shop/orders.conf /usr/local/bin/orders /etc/systemd/system/orders@.service /usr/local/lib/dslab/replication.story
