# fails: same-store
# A new store of the same four machines with the same token, the bookings typed
# back in, then the fifth member and the app's list as in the solution.
until sudo test -e /var/lib/lab-booking/seeded; do sleep 1; done
sudo systemctl stop etcd@a1 etcd@a2 etcd@b1 etcd@b2
# Every member's data thrown away, and the four files made the same: a new
# store of four, with the same token, then the fifth added as the solution
# adds it and the bookings typed back in.
for m in a1 a2 b1 b2; do
  on $m rm -rf /var/lib/etcd/member
  on $m sed -i 's#^initial-cluster: .*#initial-cluster: a1=http://10.7.1.11:2380,a2=http://10.7.1.12:2380,b1=http://10.7.2.11:2380,b2=http://10.7.2.12:2380#; s/^initial-cluster-state: .*/initial-cluster-state: new/; s/^heartbeat-interval:.*/heartbeat-interval: 100/; s/^election-timeout:.*/election-timeout: 1500/' /etc/etcd/etcd.conf.yml
done
sudo systemctl enable --now etcd@a1 etcd@a2 etcd@b1 etcd@b2
until on a1 etcdctl endpoint health 2> /dev/null; do sleep 1; done
on a1 etcdctl put booking/opened 2026-11-02
for i in $(seq 1 40); do on a1 etcdctl put booking/seat/$i "row $((i % 9 + 1)) seat $((i % 12 + 1))" > /dev/null; done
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

on office sed -i 's/^endpoints=.*/endpoints=10.7.1.11:2379,10.7.1.12:2379,10.7.2.11:2379,10.7.2.12:2379,10.7.3.11:2379/' /etc/booking/store.conf
sudo systemctl restart booking-app@office
