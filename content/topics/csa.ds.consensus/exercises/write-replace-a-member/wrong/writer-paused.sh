# fails: never-stopped
# The shop's writer stopped while the whole store is started again from its
# files and the settings typed back in, then started again: no refusal is
# logged, but the writer didn't run throughout.
until sudo test -e /var/lib/lab-shop/seeded; do sleep 1; done
sudo systemctl stop shop-writer@office
sudo systemctl stop etcd@e1 etcd@e2 etcd@e3
for m in e1 e2 e3; do on $m rm -rf /var/lib/etcd/member; done
sudo systemctl reset-failed etcd@e3
sudo systemctl enable --now etcd@e1 etcd@e2 etcd@e3
until on e1 etcdctl endpoint health 2> /dev/null; do sleep 1; done
for i in $(seq 1 30); do on e1 etcdctl put shop/config/setting-$i "value-$((i * 7 % 30))" > /dev/null; done
sudo systemctl start shop-writer@office
sleep 3
