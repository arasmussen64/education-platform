# The reference. One cluster of the four nodes; kv4, half the size, gets half
# a share of the slots; a basket's two keys share a hash tag that is different
# for every customer; then the old server's baskets come in.
#
# 1. One cluster: --cluster create shares the slots out equally, a quarter each.
on kv1 valkey-cli --cluster create 10.0.5.11:6379 10.0.5.12:6379 10.0.5.13:6379 10.0.5.14:6379 --cluster-yes
# The nodes learn about each other by gossip, a moment after create
# returns. Wait until every node says the cluster is whole before moving
# slots, or a move can stop half way.
for m in kv1 kv2 kv3 kv4; do
  until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done
done
# A weight of 0.5 for kv4: it ends with half the slots of each other node
# (16,384 x 0.5 / 3.5 = 2,341; the others 4,681 each). --cluster-weight takes
# a node's ID, which "cluster myid" prints.
small=$(on kv4 valkey-cli cluster myid)
on kv1 valkey-cli --cluster rebalance 10.0.5.11:6379 --cluster-weight "$small=0.5"
# 2. The names: only the part in braces, the hash tag, decides the slot. The
# customer in braces keeps a basket's two keys together and spreads the
# customers over every slot. (The store in braces would also keep them
# together, but would put half of all baskets, store 1's, in one slot.)
# "tee FILE <<'EOF2' ... EOF2" writes the lines between into FILE; in the
# lab you would change the two lines with nano.
on app tee /etc/shop/baskets.conf > /dev/null <<'EOF2'
# How the shop's basket service names what it keeps in the store.
# A basket is two keys: its totals (basket_key) and its items (items_key).
# In a name, <store> and <customer> are filled in for each basket: for
# customer 7 of store 5, "cart:<store>:<customer>" is cart:5:7.
basket_key = basket:<store>:{<customer>}
items_key = items:<store>:{<customer>}
# How many keys the visit count is spread over (1 to 64).
visit_counters = 32
# Where to find the store: any of its nodes will do.
nodes = 10.0.5.11:6379,10.0.5.12:6379,10.0.5.13:6379,10.0.5.14:6379
EOF2
on app shop-baskets names 7
# 3. The baskets, once, under those names.
on app shop-baskets import
on app shop-baskets show 7
# 4. Look: every slot covered, the slots shared 4,681 to 2,341, keys even.
on kv1 valkey-cli --cluster check 10.0.5.11:6379
