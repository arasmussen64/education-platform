# fails: no-node-hot
# The slots and the names fixed, and the visit count left on one key,
# which takes a third of every command on one node.
on kv1 valkey-cli --cluster fix 10.0.5.11:6379 > /dev/null
for m in kv1 kv2 kv3 kv4; do
  until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done
done
on kv1 valkey-cli --cluster rebalance 10.0.5.11:6379 > /dev/null
on app sed -i -e "s/^basket_key =.*/basket_key = basket:<store>:{<customer>}/" -e "s/^items_key =.*/items_key = items:<store>:{<customer>}/" -e "s/^visit_counters =.*/visit_counters = 1/" /etc/shop/baskets.conf
on app shop-baskets rekey
