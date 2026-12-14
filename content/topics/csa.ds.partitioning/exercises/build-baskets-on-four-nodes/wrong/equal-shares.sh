# fails: cluster-by-size
# The cluster made, and left with a quarter of the slots on every node:
# kv4, half the size, holds as many as the others.
on kv1 valkey-cli --cluster create 10.0.5.11:6379 10.0.5.12:6379 10.0.5.13:6379 10.0.5.14:6379 --cluster-yes > /dev/null
for m in kv1 kv2 kv3 kv4; do
  until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done
done
on app sed -i -e "s/^basket_key =.*/basket_key = basket:<store>:{<customer>}/" -e "s/^items_key =.*/items_key = items:<store>:{<customer>}/" /etc/shop/baskets.conf
on app shop-baskets import
