# fails: walkthrough-done
# Looked, wrote and saved the members' status, but never cut the leader off:
# one leader, in one term.
on e1 etcdctl endpoint status --cluster -w table
on e1 etcdctl member list -w table
on e1 cat /etc/etcd/etcd.conf.yml
on e1 etcdctl put shop/price 10
on e3 etcdctl get shop/price
L=$(who-leads); echo "the leader is $L"
mkdir -p ~/example
for m in e1 e2 e3; do on $m etcdctl endpoint status -w table | grep 2379; done | tee ~/example/during.txt
on e1 etcdctl put shop/price 12
