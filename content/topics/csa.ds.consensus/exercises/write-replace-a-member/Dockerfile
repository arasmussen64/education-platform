# The shop's configuration store (csa.ds.consensus's write lab): three
# members started at the first boot, the shop's 30 settings put in, and then
# e3's disk lost (shop-seed). The shop's writer on office is scenery, sealed.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY lab/consensus.sh /usr/local/lib/dslab/consensus.sh
COPY scenery/shop-writer scenery/shop-seed /usr/local/bin/
COPY scenery/shop-writer@.service scenery/shop-seed.service /etc/systemd/system/
RUN chown -R root:root /etc/netns && chmod 644 /usr/local/lib/dslab/consensus.sh \
 && chmod 755 /usr/local/bin/shop-writer && chmod 700 /usr/local/bin/shop-seed \
 && netlab enable \
 && systemctl enable etcd@e1 etcd@e2 etcd@e3 shop-seed shop-writer@office \
 && netlab seal /etc/netlab/topology /usr/local/bin/shop-writer /etc/systemd/system/shop-writer@.service
