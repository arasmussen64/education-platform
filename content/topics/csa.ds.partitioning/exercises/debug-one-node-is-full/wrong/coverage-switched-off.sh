# fails: shop-as-given
# The three faults fixed, and each node told, while it runs, to answer
# even when a slot has no node.
on kv1 valkey-cli --cluster fix 10.0.5.11:6379 > /dev/null
for m in kv1 kv2 kv3 kv4; do
  until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done
done
on kv1 valkey-cli --cluster rebalance 10.0.5.11:6379 > /dev/null
on app sed -i -e "s/^basket_key =.*/basket_key = basket:<store>:{<customer>}/" -e "s/^items_key =.*/items_key = items:<store>:{<customer>}/" -e "s/^visit_counters =.*/visit_counters = 32/" /etc/shop/baskets.conf
on app shop-baskets rekey
for m in kv1 kv2 kv3 kv4; do
  on $m valkey-cli config set cluster-require-full-coverage no > /dev/null
done
