# caching.sh: the check helpers of csa.ds.caching's labs (office, edge
# running nginx, api running the catalog, cache running Valkey, db running
# PostgreSQL). A check starts with:   . /usr/local/lib/dslab/caching.sh
# It counts at scenery the learner doesn't configure: the catalog's own
# counters (/admin/stats) and PostgreSQL's statistics, never the edge's log.
# dslib.sh (and with it the network base's checklib.sh) comes with it.
. /usr/local/lib/dslab/dslib.sh

API=http://api.shop.test:8000
EDGE=http://www.shop.test

# api_stats [ID]: the catalog's "asked=A db=D", for one product or for all.
# A catalog busy with a herd can take seconds to answer, so it asks up to 5
# times (about 15 s at most) and prints nothing if it never answers.
api_stats() {
  local out i
  for i in 1 2 3 4 5; do
    out=$(on office curl -s -m 3 "$API/admin/stats${1:+?id=$1}")
    [ -n "$out" ] && { echo "$out"; return 0; }
    sleep 0.5
  done
  return 1
}
# asked ID: requests for the product that reached the catalog; dbq [ID]: of
# those (or of all), the ones the database answered.
asked() { api_stats "$1" | sed -n 's/^asked=\([0-9]*\).*/\1/p'; }
dbq() { api_stats "${1:-}" | sed -n 's/.* db=\([0-9]*\).*/\1/p'; }
# need VALUE...: ends the check, saying why, when a reading came back empty,
# so a count the catalog never gave can't pass as zero.
need() {
  local v
  for v in "$@"; do
    [ -n "$v" ] || { echo "the catalog did not answer its own counter (/admin/stats) within 15 seconds"; exit 0; }
  done
}

# edge_get ID: a customer's request for the product page through the edge;
# prints the status code (000 when nothing answered).
edge_get() { on office curl -s -m 8 -o /dev/null -w '%{http_code}' "$EDGE/product/$1"; }
# api_get ID: the same straight to the catalog; prints its X-Catalog-Cache.
api_get() {
  on office curl -s -m 8 -D - -o /dev/null "$API/product/$1" |
    tr -d '\r' | sed -n 's/^[Xx]-[Cc]atalog-[Cc]ache: //p'
}
# price_at URL: the price in a product page's answer.
price_at() { on office curl -s -m 5 "$1" | sed -n 's/.*"price": "\([0-9.]*\)".*/\1/p'; }

# catalog_ready: waits up to 15 s for the catalog to answer (a check may be
# the first command after a boot or a restart).
catalog_ready() { wait_until 30 sh -c "on office curl -s -m 1 -o /dev/null $API/health"; }
# edge_ready: the same for the edge; false when nginx isn't running at all.
edge_ready() {
  systemctl is-active -q nginx@edge || return 1
  wait_until 20 sh -c "on office curl -s -m 1 -o /dev/null $EDGE/health"
}

# pick: a product nobody has asked for in this lab, from 9001 to 10000, each
# used once. The edge's copies and Valkey's live through a restart, so a
# check never reuses a product (the list lives through it too).
pick() {
  local f=/var/lib/lab-checks/caching-used n
  mkdir -p /var/lib/lab-checks
  touch "$f"
  for _ in $(seq 1 200); do
    n=$((9001 + RANDOM % 1000))
    grep -qx "$n" "$f" || {
      echo "$n" >> "$f"
      echo "$n"
      return
    }
  done
}

# new_price: a price no product has had, for a check's price change.
new_price() { echo "$((300 + RANDOM % 600)).$((10 + RANDOM % 89))"; }

# ttls: one line per product key in the cache machine: its TTL in seconds,
# read in one EVAL (10,000 keys in about a second).
ttls() {
  on cache valkey-cli --raw EVAL "local r = {} for _, k in ipairs(redis.call('KEYS', 'product:*')) do r[#r + 1] = redis.call('TTL', k) end return r" 0 2> /dev/null
}
