# fails: walkthrough-done
# The cut seen and saved, the price written, and e1's cable left cut at the end.
on e1 etcdctl endpoint status --cluster -w table
on e1 etcdctl member list -w table
on e1 cat /etc/etcd/etcd.conf.yml
on e1 etcdctl put shop/price 10
on e3 etcdctl get shop/price
L=$(who-leads); echo "the leader is $L"
mkdir -p ~/example
sudo netlab link $L eth0 cut; on $L etcdctl endpoint status -w table > ~/example/during.txt
sleep 4
for m in e1 e2 e3; do on $m etcdctl endpoint status -w table | grep 2379; done | tee -a ~/example/during.txt
N=$(who-leads)
on $N etcdctl put shop/price 12
sudo netlab link $L eth0 restore
sleep 3
sudo netlab link e1 eth0 cut
