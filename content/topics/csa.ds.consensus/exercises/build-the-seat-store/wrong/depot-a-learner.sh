# fails: one-store
# Four voters at North and South, and the Depot's machine added as a learner,
# which holds a copy but never votes: four voting members, two at each site.
member() {
  on "$1" tee /etc/etcd/etcd.conf.yml > /dev/null <<EOF
name: $1
data-dir: /var/lib/etcd
listen-peer-urls: http://$2:2380
initial-advertise-peer-urls: http://$2:2380
listen-client-urls: http://$2:2379,http://127.0.0.1:2379
advertise-client-urls: http://$2:2379
initial-cluster: a1=http://10.7.1.11:2380,a2=http://10.7.1.12:2380,b1=http://10.7.2.11:2380,b2=http://10.7.2.12:2380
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
# All at once: a member waits for a majority of the others to start.
sudo systemctl enable --now etcd@a1 etcd@a2 etcd@b1 etcd@b2
# Wait until the store takes a write.
until on a1 etcdctl put booking/ready yes 2> /dev/null; do sleep 1; done
# c1 joins as a learner.
# etcd refuses a change of members until the store has been whole a few
# seconds, so try until it takes it.
until on a1 etcdctl member add c1 --learner --peer-urls=http://10.7.3.11:2380; do sleep 1; done
member c1 10.7.3.11
sudo sed -i 's#^initial-cluster: .*#initial-cluster: a1=http://10.7.1.11:2380,a2=http://10.7.1.12:2380,b1=http://10.7.2.11:2380,b2=http://10.7.2.12:2380,c1=http://10.7.3.11:2380#; s/^initial-cluster-state: new/initial-cluster-state: existing/' /etc/netns/c1/etcd/etcd.conf.yml
sudo systemctl enable --now etcd@c1
sleep 5
