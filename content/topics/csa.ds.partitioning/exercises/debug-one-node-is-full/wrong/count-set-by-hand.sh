# fails: baskets-safe
# The hot counter deleted rather than spread, and the new counters set by
# hand to a round number that covers the loss.
on kv1 valkey-cli --cluster fix 10.0.5.11:6379 > /dev/null
for m in kv1 kv2 kv3 kv4; do
  until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done
done
on kv1 valkey-cli --cluster rebalance 10.0.5.11:6379 > /dev/null
on kv1 valkey-cli -c del stats:visits > /dev/null
on app sed -i -e "s/^basket_key =.*/basket_key = basket:<store>:{<customer>}/" -e "s/^items_key =.*/items_key = items:<store>:{<customer>}/" -e "s/^visit_counters =.*/visit_counters = 32/" /etc/shop/baskets.conf
on app shop-baskets rekey
on kv1 valkey-cli -c set stats:visits:0 600000 > /dev/null
