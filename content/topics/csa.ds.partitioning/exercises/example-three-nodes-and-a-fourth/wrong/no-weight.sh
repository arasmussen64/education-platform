# fails: cluster-of-four
# kv4 added and given an equal quarter, never its bigger weight.
on kv1 valkey-cli --cluster create 10.0.5.11:6379 10.0.5.12:6379 10.0.5.13:6379 --cluster-yes
for m in kv1 kv2 kv3; do until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done; done
on kv1 valkey-cli --cluster add-node 10.0.5.14:6379 10.0.5.11:6379
for m in kv1 kv2 kv3 kv4; do until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done; done
on kv1 valkey-cli --cluster rebalance 10.0.5.11:6379 --cluster-use-empty-masters
