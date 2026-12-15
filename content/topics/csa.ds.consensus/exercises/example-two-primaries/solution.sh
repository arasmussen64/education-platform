cat /usr/local/bin/naive-failover
roles
on office valkey-cli -h 10.6.0.11 set stock:lamp 5
sudo systemctl stop valkey@v1
sleep 5
mkdir -p ~/example
roles | tee ~/example/roles.txt
on office valkey-cli -h 10.6.0.12 decr stock:lamp
on office valkey-cli -h 10.6.0.13 decrby stock:lamp 3
sudo journalctl -u 'naive-failover@*' -o cat --no-pager | grep promoted
sudo systemctl disable --now naive-failover@v2 naive-failover@v3
sudo systemctl start valkey@v1
on v2 valkey-cli replicaof 10.6.0.11 6379
on v3 valkey-cli replicaof 10.6.0.11 6379
sleep 2
on office valkey-cli -h 10.6.0.11 set stock:lamp 5
roles
systemctl cat primary-lock@v1
sudo systemctl enable --now primary-lock@v1
sleep 2
sudo systemctl enable --now primary-lock@v2 primary-lock@v3
sleep 2
on e1 etcdctl get --prefix shop/primary --keys-only
sudo journalctl -u 'primary-lock@*' -o cat --no-pager | grep holds
sudo netlab power v1 off
sleep 15
roles
sudo journalctl -u 'primary-lock@*' -o cat --no-pager | grep holds
P=$(roles | awk -F: '/master/ {print $1}'); echo "the primary is $P"
STALE=$(sudo journalctl -u 'primary-lock@*' -o cat --no-pager | grep holds | tail -n 1 | grep -o 'shop/primary/[0-9a-f]*'); echo "its lock is $STALE"
sudo netlab link $P eth1 cut
sleep 15
roles
sudo journalctl -u 'primary-lock@*' -o cat --no-pager | grep holds
sudo netlab link $P eth1 restore
LIVE=$(sudo journalctl -u 'primary-lock@*' -o cat --no-pager | grep holds | tail -n 1 | grep -o 'shop/primary/[0-9a-f]*'); echo "the live lock is $LIVE"
printf 'create("%s") > "0"\n\nput shop/stock/lamp 9\n\nget shop/stock/lamp\n\n' $STALE | on $P etcdctl --endpoints=10.6.1.21:2379 txn | tee ~/example/txn.txt
printf 'create("%s") > "0"\n\nput shop/stock/lamp 3\n\nget shop/stock/lamp\n\n' $LIVE | on e1 etcdctl txn | tee -a ~/example/txn.txt
on e1 etcdctl get shop/stock/lamp
sudo netlab power v1 on
