# fails: whole-again
# e1's data folder copied onto e3 and e3 started from it: a second e1, not
# a new e3.
until sudo test -e /var/lib/lab-shop/seeded; do sleep 1; done
sudo systemctl stop etcd@e3
on e3 rm -rf /var/lib/etcd/member
on e1 tar -C /var/lib/etcd -cf - member | on e3 tar -C /var/lib/etcd -xf -
on e3 chown -R etcd:etcd /var/lib/etcd
sudo systemctl reset-failed etcd@e3
sudo systemctl enable --now etcd@e3
sleep 5
