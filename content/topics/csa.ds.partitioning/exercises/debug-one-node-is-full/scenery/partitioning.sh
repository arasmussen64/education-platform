# partitioning.sh: the partitioning labs' check helpers (root's, sourced after
# dslib.sh). The store is kv1 to kv4; the shop's own tool reads it from app.
. /usr/local/lib/dslab/dslib.sh
KV="kv1 kv2 kv3 kv4"
kv() { local m=$1; shift; timeout 3 ip netns exec "$m" valkey-cli "$@" 2> /dev/null; }
baskets() { timeout 25 ip netns exec app /usr/local/lib/netlab/lab-enter app /usr/local/lib/dslab/baskets-check "$@" 2>&1; }
shop() { timeout 10 ip netns exec app /usr/local/lib/netlab/lab-enter app /usr/local/bin/shop-baskets "$@" 2>&1; }
# all_ok: every node answers and says the cluster is whole.
all_ok() {
  local m
  for m in $KV; do kv "$m" cluster info | grep -q '^cluster_state:ok' || return 1; done
}
# slots_of M: how many slots M's own table gives M.
slots_of() {
  kv "$1" cluster nodes | awk '/myself/ { n = 0; for (i = 9; i <= NF; i++) { if ($i ~ /^\[/) continue; split($i, r, "-"); n += (r[2] == "" ? r[1] : r[2]) - r[1] + 1 } print n }'
}
# cluster_whole N: N nodes, each a working primary, every slot held, none half
# moved, and every node with the same slot table. Prints ok or one sentence.
cluster_whole() {
  local want=$1 first="" m info nodes view
  wait_until 30 all_ok || { echo "a node is down or says the cluster is not whole"; return; }
  for m in $KV; do
    info=$(kv "$m" cluster info)
    echo "$info" | grep -q "^cluster_known_nodes:$want" || { echo "a node does not know $want nodes"; return; }
    echo "$info" | grep -q "^cluster_size:$want" || { echo "the slots are not shared by $want nodes"; return; }
    echo "$info" | grep -q '^cluster_slots_assigned:16384' || { echo "a slot has no node"; return; }
    nodes=$(kv "$m" cluster nodes)
    echo "$nodes" | grep -q '\[' && { echo "a slot is half moved"; return; }
    echo "$nodes" | grep -Eq 'slave|fail|handshake|noaddr' && { echo "a node is not a working primary"; return; }
    view=$(echo "$nodes" | awk '{ id = $1; $1 = $2 = $3 = $4 = $5 = $6 = $7 = $8 = ""; print id, $0 }' | sort)
    [ -z "$first" ] && first=$view
    [ "$view" = "$first" ] || { echo "the nodes do not agree on who holds which slot"; return; }
  done
  echo ok
}
# no_node_hot: from the names the shop uses and the cluster's own slot
# table, no node holds more than 40% of the shop's keys or answers more than
# 40% of its commands, and all four hold some.
no_node_hot() {
  local w
  w=$(baskets where)
  echo "$w" | awk '
    / keys / { n++; if ($3 > 40) heavy = 1; if ($5 > 40) busy = 1; if ($3 == 0) empty = 1 }
    END {
      if (n != 4 || empty) print "fewer than four nodes hold the shop'\''s keys"
      else if (heavy) print "a node holds more than 40% of the shop'\''s keys"
      else if (busy) print "a node answers more than 40% of the shop'\''s commands"
      else print "ok"
    }'
}
# shop_as_given: the basket service runs (and starts at boot), its views
# succeed for 4 s, and the shop's program, the network and each node's own
# settings, in its file and as it runs, are as the lab gave them.
shop_as_given() {
  local c a b m
  running shop-baskets@app || { echo "the basket service is not running, or won't start at boot"; return; }
  [ "$(netlab intact)" = intact ] || { echo "a file that was not yours to change has changed"; return; }
  wait_until 30 all_ok || { echo "a node is down or says the cluster is not whole"; return; }
  for m in $KV; do
    [ "$(kv "$m" config get cluster-require-full-coverage | tail -n 1)" = yes ] || { echo "a node's settings were changed while it ran"; return; }
  done
  sleep 1
  c=$(cursor)
  a=$(shop visits)
  sleep 4
  b=$(shop visits)
  case "$a$b" in "" | *[!0-9]*) echo "the visit count can't be read, so views are not being served"; return ;; esac
  [ "$((b - a))" -ge 280 ] || { echo "views are not being served"; return; }
  journal_since "$c" shop-baskets@app | grep -q 'view failed' && { echo "views are failing"; return; }
  echo ok
}
