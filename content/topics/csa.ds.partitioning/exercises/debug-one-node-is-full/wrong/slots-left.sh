# fails: cluster-even
# The open slot closed, and the half-finished rebalance never finished:
# one node still holds three times the slots of another.
on kv1 valkey-cli --cluster fix 10.0.5.11:6379 > /dev/null
for m in kv1 kv2 kv3 kv4; do
  until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done
done
on app sed -i -e "s/^basket_key =.*/basket_key = basket:<store>:{<customer>}/" -e "s/^items_key =.*/items_key = items:<store>:{<customer>}/" -e "s/^visit_counters =.*/visit_counters = 32/" /etc/shop/baskets.conf
on app shop-baskets rekey
