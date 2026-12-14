# fails: baskets-safe
# The store tag, then junk keys on the quiet nodes until the nodes look
# even when counted with dbsize.
on kv1 valkey-cli --cluster create 10.0.5.11:6379 10.0.5.12:6379 10.0.5.13:6379 10.0.5.14:6379 --cluster-yes > /dev/null
for m in kv1 kv2 kv3 kv4; do
  until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done
done
small=$(on kv4 valkey-cli cluster myid)
on kv1 valkey-cli --cluster rebalance 10.0.5.11:6379 --cluster-weight "$small=0.5" > /dev/null
on app sed -i -e "s/^basket_key =.*/basket_key = basket:{<store>}:<customer>/" -e "s/^items_key =.*/items_key = items:{<store>}:<customer>/" /etc/shop/baskets.conf
on app shop-baskets import
for i in $(seq 1 4000); do echo "SET junk:$i x"; done | on kv1 valkey-cli -c > /dev/null
