# fails: survives-a-site
# The store fixed, and the app given one member at each of two sites, one of
# them by a name office's hosts file gives it (so the check must look names up).
until sudo test -e /var/lib/lab-booking/seeded; do sleep 1; done
for m in a1 a2 b1 b2; do
  on $m sed -i 's/^heartbeat-interval:.*/heartbeat-interval: 100/; s/^election-timeout:.*/election-timeout: 1500/' /etc/etcd/etcd.conf.yml
done
sudo systemctl restart etcd@a1 etcd@a2 etcd@b1 etcd@b2
until on a1 etcdctl endpoint health 2> /dev/null; do sleep 1; done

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

echo '10.7.1.11 a1.booking.test' | on office tee -a /etc/hosts > /dev/null
on office sed -i 's/^endpoints=.*/endpoints=a1.booking.test:2379,10.7.2.11:2379/' /etc/booking/store.conf
sudo systemctl restart booking-app@office
