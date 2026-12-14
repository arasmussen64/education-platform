# fails: cluster-even
# kv4 emptied and dropped from the cluster, so three nodes share the slots.
on kv1 valkey-cli --cluster fix 10.0.5.11:6379 > /dev/null
for m in kv1 kv2 kv3 kv4; do
  until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done
done
gone=$(on kv4 valkey-cli cluster myid)
on kv1 valkey-cli --cluster rebalance 10.0.5.11:6379 --cluster-weight "$gone=0" > /dev/null
on kv1 valkey-cli --cluster del-node 10.0.5.11:6379 "$gone" > /dev/null
on app sed -i -e "s/^basket_key =.*/basket_key = basket:<store>:{<customer>}/" -e "s/^items_key =.*/items_key = items:<store>:{<customer>}/" -e "s/^visit_counters =.*/visit_counters = 32/" /etc/shop/baskets.conf
on app shop-baskets rekey
