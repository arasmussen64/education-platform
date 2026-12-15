# fails: whole-again never-stopped
# The whole store started again from its files: every member stopped and
# emptied, then started as new. Writes stop meanwhile, and the settings are gone.
until sudo test -e /var/lib/lab-shop/seeded; do sleep 1; done
sudo systemctl stop etcd@e1 etcd@e2 etcd@e3
for m in e1 e2 e3; do on $m rm -rf /var/lib/etcd/member; done
sudo systemctl reset-failed etcd@e3
sudo systemctl enable --now etcd@e1 etcd@e2 etcd@e3
until on e1 etcdctl endpoint health 2> /dev/null; do sleep 1; done
