# fails: whole-again
# Removed and added, but e3's file still says the store is new, so e3 tries
# to start a store of its own and stops.
until sudo test -e /var/lib/lab-shop/seeded; do sleep 1; done
# 2. Take the dead member out first. The store is then two members, which
#    both answer, so it keeps its majority throughout; adding first would make
#    it four members with two answering, which etcd refuses.
id=$(on e1 etcdctl member list | awk -F', ' '$3 == "e3" {print $1}')
on e1 etcdctl member remove $id

# 3. Add the new e3, at the same address.
on e1 etcdctl member add e3 --peer-urls=http://10.5.0.13:2380

# 4. e3's file: the store already exists, so e3 joins it rather than
#    starting a store of its own; and its data folder starts empty.
sudo systemctl stop etcd@e3
on e3 rm -rf /var/lib/etcd/member

# 5. Start it, and keep it on at boot.
sudo systemctl reset-failed etcd@e3
sudo systemctl enable --now etcd@e3
sleep 5
on e1 etcdctl endpoint status --cluster -w table
