# fails: cluster-of-four
# Three nodes only: kv4 never added, so the rebalance has nowhere to move to.
on kv1 valkey-cli --cluster create 10.0.5.11:6379 10.0.5.12:6379 10.0.5.13:6379 --cluster-yes
for m in kv1 kv2 kv3; do until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done; done
on kv1 valkey-cli --cluster rebalance 10.0.5.11:6379 --cluster-use-empty-masters
