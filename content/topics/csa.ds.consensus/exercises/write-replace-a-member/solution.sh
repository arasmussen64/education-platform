# e3's member is replaced, not repaired: its data folder is gone, and a
# member is its data, so the store must forget the old e3 and take a new one.
#
# The contract applies this the moment the lab boots, so it first waits for
# the lab's own first boot to finish (a learner never needs this line).
until sudo test -e /var/lib/lab-shop/seeded; do sleep 1; done

# 1. Look: two members started, e3 listed and not answering.
on e1 etcdctl member list -w table
sudo journalctl -u etcd@e3 -n 5 --no-pager

# 2. Take the dead member out first. The store is then two members, which
#    both answer, so it keeps its majority throughout; adding first would make
#    it four members with two answering, which etcd refuses.
id=$(on e1 etcdctl member list | awk -F', ' '$3 == "e3" {print $1}')
on e1 etcdctl member remove $id

# 3. Add the new e3, at the same address. (etcd refuses a change of members,
#    "unhealthy cluster", until the store has been whole for a few seconds;
#    the line tries until it is taken.)
until on e1 etcdctl member add e3 --peer-urls=http://10.5.0.13:2380; do sleep 1; done

# 4. e3's file: the store already exists, so e3 joins it rather than
#    starting a store of its own; and its data folder starts empty.
on e3 sed -i 's/^initial-cluster-state: new/initial-cluster-state: existing/' /etc/etcd/etcd.conf.yml
sudo systemctl stop etcd@e3
on e3 rm -rf /var/lib/etcd/member

# 5. Start it, and keep it on at boot.
sudo systemctl reset-failed etcd@e3
sudo systemctl enable --now etcd@e3
until on e3 etcdctl endpoint health 2> /dev/null; do sleep 1; done
on e1 etcdctl endpoint status --cluster -w table
