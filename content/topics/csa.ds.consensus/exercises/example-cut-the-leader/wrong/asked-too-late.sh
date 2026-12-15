# fails: walkthrough-done
# The cut-off leader asked about itself four seconds after the cut, when it has
# already stepped down: only the new leader says true.
on e1 etcdctl endpoint status --cluster -w table
on e1 etcdctl member list -w table
on e1 cat /etc/etcd/etcd.conf.yml
on e1 etcdctl put shop/price 10
on e3 etcdctl get shop/price
L=$(who-leads); echo "the leader is $L"
mkdir -p ~/example
sudo netlab link $L eth0 cut
sleep 4
on $L etcdctl endpoint status -w table > ~/example/during.txt
for m in e1 e2 e3; do on $m etcdctl endpoint status -w table | grep 2379; done | tee -a ~/example/during.txt
N=$(who-leads)
on $N etcdctl put shop/price 12
sudo netlab link $L eth0 restore
sleep 3
