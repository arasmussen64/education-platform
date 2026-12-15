# Three faults, fixed in the one order that works: nothing can be added to a
# store that can't keep a leader, so the timings come first.
#
# The contract applies this the moment the lab boots, so it first waits for
# the lab's own first boot to finish (about half a minute; a learner never
# needs this line).
until sudo test -e /var/lib/lab-booking/seeded; do sleep 1; done

# 1. Timings for a 120 ms round trip (etcd's rule: a heartbeat of about one
#    round trip, an election timeout of at least ten): 100 and 1,500, on all
#    four members, and a restart, since etcd reads its file only as it starts.
for m in a1 a2 b1 b2; do
  on $m sed -i 's/^heartbeat-interval:.*/heartbeat-interval: 100/; s/^election-timeout:.*/election-timeout: 1500/' /etc/etcd/etcd.conf.yml
done
sudo systemctl restart etcd@a1 etcd@a2 etcd@b1 etcd@b2
until on a1 etcdctl endpoint health 2> /dev/null; do sleep 1; done

# 2. A fifth voting member at the Depot: two and two over two sites can't
#    survive the loss of either; two, two and one can. Added first (the store
#    is told), then its file, with "existing", then started and enabled. The
#    "tee FILE <<EOF ... EOF" form writes the lines between the EOFs into the
#    file on c1, as typing them into nano would. etcd refuses a change of
#    members ("unhealthy cluster") until the store has been whole for a few
#    seconds, so the first line tries until it is taken.
until on a1 etcdctl member add c1 --peer-urls=http://10.7.3.11:2380; do sleep 1; done
on c1 tee /etc/etcd/etcd.conf.yml > /dev/null <<EOF
name: c1
data-dir: /var/lib/etcd
listen-peer-urls: http://10.7.3.11:2380
initial-advertise-peer-urls: http://10.7.3.11:2380
listen-client-urls: http://10.7.3.11:2379,http://127.0.0.1:2379
advertise-client-urls: http://10.7.3.11:2379
initial-cluster: a1=http://10.7.1.11:2380,a2=http://10.7.1.12:2380,b1=http://10.7.2.11:2380,b2=http://10.7.2.12:2380,c1=http://10.7.3.11:2380
initial-cluster-state: existing
initial-cluster-token: booking-store
heartbeat-interval: 100
election-timeout: 1500
EOF
sudo systemctl enable --now etcd@c1
until on c1 etcdctl endpoint health 2> /dev/null; do sleep 1; done
on a1 etcdctl member list -w table

# 3. The app lists every member, so it can carry on through any of them,
#    and reads its settings again.
on office sed -i 's/^endpoints=.*/endpoints=10.7.1.11:2379,10.7.1.12:2379,10.7.2.11:2379,10.7.2.12:2379,10.7.3.11:2379/' /etc/booking/store.conf
sudo systemctl restart booking-app@office
