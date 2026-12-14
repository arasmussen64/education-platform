netlab show
on kv1 valkey-cli cluster info
on kv1 valkey-cli --cluster create 10.0.5.11:6379 10.0.5.12:6379 10.0.5.13:6379 --cluster-yes
for m in kv1 kv2 kv3; do until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done; done
on kv1 valkey-cli cluster nodes
on app grep _key /etc/shop/baskets.conf
on app shop-baskets names 17
on app shop-baskets import
on app shop-baskets show 17
on kv1 valkey-cli --cluster info 10.0.5.11:6379
on kv1 valkey-cli cluster keyslot 'basket:{17}'
on kv1 valkey-cli hget 'basket:{17}' total
on kv1 valkey-cli -c hget 'basket:{17}' total
on kv1 valkey-cli cluster keyslot 'items:{17}'
on kv1 valkey-cli cluster keyslot 'basket:17'
on kv1 valkey-cli cluster keyslot 'items:17'
on kv1 valkey-cli -c exists 'basket:17' 'items:17'
for m in kv1 kv2 kv3; do on $m valkey-cli info stats | grep instantaneous_ops_per_sec; done
on kv3 valkey-cli cluster countkeysinslot 12304
on kv1 valkey-cli --hotkeys
for m in kv1 kv2 kv3; do on $m valkey-cli --scan | sed "s/^/$m /"; done | LC_ALL=C sort -k 2 > ~/before.txt
wc -l ~/before.txt
on kv1 valkey-cli --cluster add-node 10.0.5.14:6379 10.0.5.11:6379
for m in kv1 kv2 kv3 kv4; do on $m valkey-cli cluster info | grep -E '^cluster_(state|known_nodes)'; done
for m in kv1 kv2 kv3 kv4; do until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done; done
c=$(journalctl -u shop-baskets@app -n 0 --show-cursor | sed -n 's/^-- cursor: //p')
on kv1 valkey-cli --cluster rebalance 10.0.5.11:6379 --cluster-use-empty-masters
journalctl -u shop-baskets@app --after-cursor "$c" | grep -c 'view failed'
for m in kv1 kv2 kv3 kv4; do on $m valkey-cli --scan | sed "s/^/$m /"; done | LC_ALL=C sort -k 2 > ~/after.txt
LC_ALL=C join -j 2 ~/before.txt ~/after.txt | awk '$2 != $3' | wc -l
awk '{print "cluster keyslot", $2}' ~/before.txt | on kv1 valkey-cli | awk '$1 % 3 != $1 % 4' | wc -l
big=$(on kv4 valkey-cli cluster myid)
on kv1 valkey-cli --cluster rebalance 10.0.5.11:6379 --cluster-weight "$big=1.5"
on kv1 valkey-cli --cluster info 10.0.5.11:6379
