# The shop's configuration store (csa.ds.consensus's first worked example):
# three members, started at boot with etcd's defaults. who-leads is ours.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY lab/consensus.sh /usr/local/lib/dslab/consensus.sh
COPY scenery/who-leads /usr/local/bin/who-leads
RUN chown -R root:root /etc/netns && chmod 644 /usr/local/lib/dslab/consensus.sh && chmod 755 /usr/local/bin/who-leads \
 && netlab enable \
 && netlab seal /etc/netlab/topology
