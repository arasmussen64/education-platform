# The seat store: five members, two at North, two at South and one at the
# Depot. Any one site lost leaves at least three of the five, a majority,
# and so do any two machines lost; three members would survive a site but
# not two machines, and two sites alone can never survive the loss of either.
# Timings for a 120 ms round trip by etcd's rule: a heartbeat of about one
# round trip (60 to 180 ms) and an election timeout of at least ten (1,200
# ms or more): 100 and 1,500 here.
#
# member NAME ADDRESS writes one member's file. "tee FILE <<EOF ... EOF"
# writes the lines between the two EOFs into FILE on that machine (a here
# document), with $1 and $2 filled in; typing the same lines into nano does
# the same. initial-cluster names all five, and is read only at the first
# start.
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
heartbeat-interval: 100
election-timeout: 1500
EOF
}
member a1 10.7.1.11
member a2 10.7.1.12
member b1 10.7.2.11
member b2 10.7.2.12
member c1 10.7.3.11
# All five at once: a member waits for a majority of the others to start.
sudo systemctl enable --now etcd@a1 etcd@a2 etcd@b1 etcd@b2 etcd@c1
# Wait until the store takes a write, then look.
until on a1 etcdctl put booking/ready yes 2> /dev/null; do sleep 1; done
on a1 etcdctl endpoint status --cluster -w table
