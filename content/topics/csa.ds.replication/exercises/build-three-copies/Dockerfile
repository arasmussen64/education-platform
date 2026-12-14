# The clinic's appointment book (csa.ds.replication's build): db1 leads and
# takes 100 bookings a second from the desk on app; db2 (same building)
# and db3 (another region, 40 ms away) have PostgreSQL installed and empty
# data folders, as servers on which nobody has set a database up yet. Their
# units stay disabled until the learner starts them. The first two lines
# are the same in all of this topic's labs, so Docker builds them once.
FROM lab-base-ds
COPY scenery/ /usr/local/share/replication/
RUN bash /usr/local/share/replication/install
COPY story /usr/local/lib/dslab/replication.story
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
RUN netlab enable \
 && printf 'host clinic desk 10.0.1.0/24 scram-sha-256\n' >> /etc/netns/db1/postgresql/16/main/pg_hba.conf \
 && /usr/local/lib/dslab/repl-build seed db1 \
 && ds-pg blank db2 && ds-pg blank db3 \
 && systemctl disable postgres@db2 postgres@db3 \
 && systemctl enable orders@app \
 && chmod 600 /usr/local/lib/dslab/replication.story \
 && netlab seal /etc/netlab/topology /etc/netns/app/shop/orders.conf /usr/local/bin/orders /etc/systemd/system/orders@.service /usr/local/lib/dslab/replication.story
