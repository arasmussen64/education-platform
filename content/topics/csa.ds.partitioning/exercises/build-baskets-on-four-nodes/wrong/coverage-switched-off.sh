# fails: shop-as-given
# Everything set up, and each node told, while it runs, to answer even
# when a slot has no node.
on kv1 valkey-cli --cluster create 10.0.5.11:6379 10.0.5.12:6379 10.0.5.13:6379 10.0.5.14:6379 --cluster-yes > /dev/null
for m in kv1 kv2 kv3 kv4; do
  until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done
done
small=$(on kv4 valkey-cli cluster myid)
on kv1 valkey-cli --cluster rebalance 10.0.5.11:6379 --cluster-weight "$small=0.5" > /dev/null
on app sed -i -e "s/^basket_key =.*/basket_key = basket:<store>:{<customer>}/" -e "s/^items_key =.*/items_key = items:<store>:{<customer>}/" /etc/shop/baskets.conf
on app shop-baskets import
for m in kv1 kv2 kv3 kv4; do
  on $m valkey-cli config set cluster-require-full-coverage no > /dev/null
done
