# fails: one-store
# Each machine's file lists only itself: five stores of one member, each of which
# takes a write.
member() {
  on "$1" tee /etc/etcd/etcd.conf.yml > /dev/null <<EOF
name: $1
data-dir: /var/lib/etcd
listen-peer-urls: http://$2:2380
initial-advertise-peer-urls: http://$2:2380
listen-client-urls: http://$2:2379,http://127.0.0.1:2379
advertise-client-urls: http://$2:2379
initial-cluster: $1=http://$2:2380
initial-cluster-state: new
initial-cluster-token: seat-store
heartbeat-interval: 100
election-timeout: 1500
EOF
}
member a1 10.7.1.11
member a2 10.7.1.12
member b1 10.7.2.11
member b2 10.7.2.12
member c1 10.7.3.11
# All at once: a member waits for a majority of the others to start.
sudo systemctl enable --now etcd@a1 etcd@a2 etcd@b1 etcd@b2 etcd@c1
# Wait until the store takes a write.
for m in a1 a2 b1 b2 c1; do until on $m etcdctl put booking/ready yes 2> /dev/null; do sleep 1; done; done
