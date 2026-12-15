# fails: one-store-of-three
# s1 first started with a list of itself only; its file corrected and the
# member restarted, but its data folder kept: s1 is still a store of one.
on s1 sed -i "s/^name: ___/name: s1/; s#http://___:#http://10.4.0.11:#; s#http://___:#http://10.4.0.11:#; s#^initial-cluster: ___#initial-cluster: s1=http://10.4.0.11:2380#" /etc/etcd/etcd.conf.yml
sudo systemctl enable --now etcd@s1
until on s1 etcdctl put depot/opened 2026-12-14 2> /dev/null; do sleep 1; done
# Each machine's gaps filled with sed, as typing them into nano would: its
# name, its address in the two listen lines, the list of all three members,
# and on s3 "new" (a store being created, as on s1 and s2).
LIST="s1=http://10.4.0.11:2380,s2=http://10.4.0.12:2380,s3=http://10.4.0.13:2380"
on s1 sed -i "s/^name: ___/name: s1/; s#http://___:#http://10.4.0.11:#; s#http://___:#http://10.4.0.11:#; s#^initial-cluster: .*#initial-cluster: $LIST#" /etc/etcd/etcd.conf.yml
on s2 sed -i "s/^name: ___/name: s2/; s#http://___:#http://10.4.0.12:#; s#http://___:#http://10.4.0.12:#; s#^initial-cluster: ___#initial-cluster: $LIST#" /etc/etcd/etcd.conf.yml
on s3 sed -i "s/^name: ___/name: s3/; s#http://___:#http://10.4.0.13:#; s#http://___:#http://10.4.0.13:#; s#^initial-cluster: ___#initial-cluster: $LIST#; s/^initial-cluster-state: ___/initial-cluster-state: new/" /etc/etcd/etcd.conf.yml
on s3 cat /etc/etcd/etcd.conf.yml
# All three at once: each waits for a majority of the store.
sudo systemctl restart etcd@s1
sudo systemctl enable --now etcd@s2 etcd@s3
until on s1 etcdctl put depot/opened 2026-12-14 2> /dev/null; do sleep 1; done
on s1 etcdctl member list -w table
