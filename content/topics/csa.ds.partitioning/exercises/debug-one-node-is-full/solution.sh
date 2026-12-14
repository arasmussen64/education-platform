# The three faults, and the fix for each.
#
# 3. (First, because the other two fixes move keys.) A rebalance was stopped
#    half way: kv3 holds 6,144 slots and kv4 2,048, and one slot is still
#    open, migrating from kv3 to kv4 ("--cluster check" warns of it).
#    "--cluster fix" closes the open slot; then a rebalance finishes the job,
#    4,096 slots each.
on kv1 valkey-cli --cluster check 10.0.5.11:6379
on kv1 valkey-cli --cluster fix 10.0.5.11:6379
for m in kv1 kv2 kv3 kv4; do
  until on $m valkey-cli cluster info | grep -q '^cluster_state:ok'; do sleep 1; done
done
on kv1 valkey-cli --cluster rebalance 10.0.5.11:6379
# 1. The full node: the baskets are tagged by store ({<store>}), so store 1's
#    half of all baskets share one slot, 2,400 of the 4,800 keys on one node
#    ("--cluster info" counts keys per node; "cluster countkeysinslot" the
#    keys in that slot). No rebalance can split one slot: the tag has to
#    change. The customer in braces keeps a basket's two keys in one slot
#    and spreads the customers over all of them.
# 2. The busy node: one visit counter, stats:visits, takes a third of all
#    commands ("valkey-cli --hotkeys" on the busy node names it). Spread over
#    32 counters, it is a third shared out over every node.
# "tee FILE <<'EOF2' ... EOF2" writes the lines between into FILE; in the
# lab you would change the three lines with nano.
on app tee /etc/shop/baskets.conf > /dev/null <<'EOF2'
# How the shop's basket service names what it keeps in the store.
# A basket is two keys: its totals (basket_key) and its items (items_key).
# In a name, <store> and <customer> are filled in for each basket.
basket_key = basket:<store>:{<customer>}
items_key = items:<store>:{<customer>}
# How many keys the visit count is spread over (1 to 64).
visit_counters = 32
# Where to find the store: any of its nodes will do.
nodes = 10.0.5.11:6379,10.0.5.12:6379,10.0.5.13:6379,10.0.5.14:6379
EOF2
# Move every basket and the visit count to the new names.
on app shop-baskets rekey
on app shop-baskets visits
on kv1 valkey-cli --cluster check 10.0.5.11:6379
