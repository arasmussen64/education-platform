# The cinema chain's seat store (csa.ds.consensus's build): seven machines
# at three sites with etcd 3.4 installed, an empty file each, and no member
# started. The checks' helpers are this topic's own (lab/consensus.sh).
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY lab/consensus.sh /usr/local/lib/dslab/consensus.sh
RUN chown -R root:root /etc/netns && chmod 644 /usr/local/lib/dslab/consensus.sh \
 && netlab enable \
 && netlab seal /etc/netlab/topology
