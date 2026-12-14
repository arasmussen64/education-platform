# The shop's two cities, out of step (csa.ds.consistency's debug): the
# worked example's pair after a colleague's "tuning". The first two lines
# are the same in all of this topic's two-city labs, so Docker builds them
# once. Sydney's tuning file and the depot's service file are the
# learner's; the role settings are made in Lisbon's database before Sydney's
# copy is taken (faults.sql).
FROM lab-base-ds
COPY scenery/ /usr/local/share/consistency/
RUN bash /usr/local/share/consistency/install shop
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY faults.sql /tmp/faults.sql
RUN netlab enable \
 && chown postgres:postgres /etc/netns/db-syd/postgresql/16/main/conf.d/tuning.conf \
 && /usr/local/lib/dslab/pair-build local /tmp/faults.sql \
 && rm /tmp/faults.sql \
 && netlab seal /etc/netlab/topology $(/usr/local/lib/dslab/pair-build --scenery)
