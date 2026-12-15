# fails: whole-again
# The new e3 added before the old one is taken out: etcd refuses it, and e3
# is started as it was.
until sudo test -e /var/lib/lab-shop/seeded; do sleep 1; done
on e1 etcdctl member add e3 --peer-urls=http://10.5.0.13:2380 || true
on e3 sed -i 's/^initial-cluster-state: new/initial-cluster-state: existing/' /etc/etcd/etcd.conf.yml
sudo systemctl reset-failed etcd@e3
sudo systemctl enable etcd@e3
sudo systemctl restart etcd@e3
sleep 5
