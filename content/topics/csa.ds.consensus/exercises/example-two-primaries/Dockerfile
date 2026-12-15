# The shop's stock database (Valkey, v1 to v3) and its etcd store (e1 to
# e3), for csa.ds.consensus's second worked example. The two watchers start
# at boot; the lock units are there for the walkthrough to start. Everything
# in scenery/ is ours.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY lab/consensus.sh /usr/local/lib/dslab/consensus.sh
COPY scenery/naive-failover scenery/be-primary scenery/roles /usr/local/bin/
COPY scenery/naive-failover@.service scenery/primary-lock@.service /etc/systemd/system/
RUN chown -R root:root /etc/netns && chmod 644 /usr/local/lib/dslab/consensus.sh \
 && chmod 755 /usr/local/bin/naive-failover /usr/local/bin/be-primary /usr/local/bin/roles \
 && netlab enable \
 && chown -R valkey:valkey /etc/netns/v1/valkey /etc/netns/v2/valkey /etc/netns/v3/valkey \
 && systemctl enable naive-failover@v2 naive-failover@v3 \
 && netlab seal /etc/netlab/topology
