# The booking company's store (csa.ds.consensus's debug). a1, a2 and b1 are
# the store's first members and b2 joins at the first boot (booking-seed,
# which also puts last month's bookings in and makes last Thursday's change:
# timings of 20 and 100 ms). c1 has etcd installed and an empty file. The
# booking app on office is scenery, sealed; its settings are the learner's.
FROM lab-base-ds
COPY topology /etc/netlab/topology
COPY machines/ /etc/netns/
COPY lab/consensus.sh /usr/local/lib/dslab/consensus.sh
COPY scenery/booking-app scenery/booking-seed /usr/local/bin/
COPY scenery/booking-app@.service scenery/booking-seed.service /etc/systemd/system/
RUN chown -R root:root /etc/netns && chmod 644 /usr/local/lib/dslab/consensus.sh && mkdir -p /etc/booking \
 && chmod 755 /usr/local/bin/booking-app && chmod 700 /usr/local/bin/booking-seed \
 && netlab enable \
 && systemctl enable etcd@a1 etcd@a2 etcd@b1 booking-seed booking-app@office \
 && netlab seal /etc/netlab/topology /usr/local/bin/booking-app /etc/systemd/system/booking-app@.service
