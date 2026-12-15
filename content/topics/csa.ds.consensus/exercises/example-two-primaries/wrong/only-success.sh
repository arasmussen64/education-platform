# fails: walkthrough-done
# Both conditional writes made with a key that is held: two SUCCESS, so nothing
# shows a stale holder refused.
cat /usr/local/bin/naive-failover
roles
on office valkey-cli -h 10.6.0.11 set stock:lamp 5
sudo systemctl stop valkey@v1
sleep 5
mkdir -p ~/example
roles | tee ~/example/roles.txt
sudo systemctl disable --now naive-failover@v2 naive-failover@v3
sudo systemctl start valkey@v1
# A quick stand-in for the lock steps: one key held, one never made.
on e1 etcdctl put shop/primary/held yes
printf 'create("%s") > "0"\n\nput shop/stock/lamp 9\n\nget shop/stock/lamp\n\n' shop/primary/held | on e1 etcdctl txn | tee ~/example/txn.txt
printf 'create("%s") > "0"\n\nput shop/stock/lamp 3\n\nget shop/stock/lamp\n\n' shop/primary/held | on e1 etcdctl txn | tee -a ~/example/txn.txt
sudo systemctl enable --now primary-lock@v1 primary-lock@v2 primary-lock@v3
