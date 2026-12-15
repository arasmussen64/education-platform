# The parcel depot's store (csa.ds.consensus's fill-in): three machines with
# etcd installed, each with a file that has gaps, and no member started.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY lab/consensus.sh /usr/local/lib/dslab/consensus.sh
RUN chown -R root:root /etc/netns && chmod 644 /usr/local/lib/dslab/consensus.sh \
 && netlab enable \
 && netlab seal /etc/netlab/topology
