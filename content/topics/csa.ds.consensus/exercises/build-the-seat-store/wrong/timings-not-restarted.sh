# fails: timings-fit
# Started with the defaults, and the files given the right timings afterwards
# with nothing restarted: the members still run the defaults.
member() {
  on "$1" tee /etc/etcd/etcd.conf.yml > /dev/null <<EOF
name: $1
data-dir: /var/lib/etcd
listen-peer-urls: http://$2:2380
initial-advertise-peer-urls: http://$2:2380
listen-client-urls: http://$2:2379,http://127.0.0.1:2379
advertise-client-urls: http://$2:2379
initial-cluster: a1=http://10.7.1.11:2380,a2=http://10.7.1.12:2380,b1=http://10.7.2.11:2380,b2=http://10.7.2.12:2380,c1=http://10.7.3.11:2380
initial-cluster-state: new
initial-cluster-token: seat-store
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
until on a1 etcdctl put booking/ready yes 2> /dev/null; do sleep 1; done
sudo sed -i '$ a heartbeat-interval: 100\nelection-timeout: 1500' /etc/netns/{a1,a2,b1,b2,c1}/etcd/etcd.conf.yml
