# latency.sh: the latency labs' own check helpers (csa.ds.latency's scenery;
# root's, mode 600). A check starts with:   . /usr/local/lib/dslab/latency.sh
# It loads dslib.sh (and so the network base's checklib.sh) first. Each
# helper asks the real system and changes nothing the learner made; the
# products it writes into the store are new ones, removed again afterwards.
. /usr/local/lib/dslab/dslib.sh

SITE=https://www.shop.test
WARM=4 # requests each connection makes before it is timed: at least the servers in rotation

# api_listening M: product-api@M is running and answering TLS on 8443.
api_listening() { on "$1" ss -Hltn 'sport = :8443' 2> /dev/null | grep -q LISTEN; }

# replica_has_products: the replica holds the last product seeded at boot.
replica_has_products() { [[ $(ip netns exec replica valkey-cli get name:500 2> /dev/null) == product-500 ]]; }

# scenery_ready: waits for the shop's own parts: the products seeded at
# boot (up to 15 s), the replica's copy of them (up to 20 s more: its first
# sync crosses to the primary, and on a busy machine it came after the
# solution was applied), and every enabled product-api@ listening. Never the
# edge, which is the learner's.
scenery_ready() {
  local u m
  wait_until 30 systemctl is-active --quiet shop-seed.service || return 1
  wait_until 40 replica_has_products || return 1
  for u in $(systemctl list-unit-files 'product-api@*' --state=enabled --no-legend 2> /dev/null | awk '{print $1}'); do
    m=${u#product-api@}
    m=${m%.service}
    wait_until 30 api_listening "$m" || return 1
  done
}

# code_of URL: the status of one request from the office (000 when none came).
code_of() { on office curl -s -o /dev/null -m 5 -w '%{http_code}' "$1" 2> /dev/null; }

# edge_answers: the shop answers a product page through the edge, trying for
# about 10 s (a reload or a restart may have just happened).
edge_answers() {
  local i
  for i in 1 2 3 4 5 6 7 8 9 10; do
    [[ $(code_of "$SITE/product/1") == 200 ]] && return 0
    sleep 1
  done
  return 1
}

# fresh N: writes N products that exist nowhere yet into the primary store
# (product ID-1 to ID-N, named fresh-ID-i, priced i) and waits (up to 10 s)
# for the replica to have the last of them. Prints ID. A cache anywhere on
# the path can't answer for a product nobody has asked for before.
fresh() {
  local n=$1 id i
  id=$(newid c)
  for ((i = 1; i <= n; i++)); do
    printf 'SET name:%s-%d fresh-%s-%d\r\nSET price:%s-%d %d\r\nSET stock:%s-%d %d\r\n' \
      "$id" "$i" "$id" "$i" "$id" "$i" "$i" "$id" "$i" "$i"
  done | on primary valkey-cli --pipe > /dev/null 2>&1
  wait_until 20 bash -c "[ \"\$(ip netns exec replica valkey-cli get name:$id-$n 2> /dev/null)\" = fresh-$id-$n ]"
  echo "$id"
}

# forget ID N: removes fresh's products again.
forget() {
  local id=$1 n=$2 i
  for ((i = 1; i <= n; i++)); do
    printf 'DEL name:%s-%d price:%s-%d stock:%s-%d\r\n' "$id" "$i" "$id" "$i" "$id" "$i"
  done | on primary valkey-cli --pipe > /dev/null 2>&1
}

# _round ID TAG FIRST PER: four connections at once from the office, as four
# customers' browsers, each asking for PER products one after another
# (connection c asks for ID-(FIRST + c*PER) onwards). Each connection's
# first WARM requests pay for its handshakes and are left out. Appends the
# times (ms) to $work/TAG.times and counts in $work/right the answers that
# held the right product.
_round() {
  local id=$1 tag=$2 first=$3 per=$4 c a b i
  for c in 0 1 2 3; do
    a=$((first + c * per))
    b=$((a + per - 1))
    on office curl -s -m 10 --connect-timeout 5 -o "$work/$tag-body-#1" -w '%{time_total} %{http_code}\n' \
      "$SITE/product/$id-[$a-$b]" > "$work/$tag-raw$c" 2> /dev/null &
  done
  wait
  for c in 0 1 2 3; do
    tail -n +$((WARM + 1)) "$work/$tag-raw$c"
  done | awk '{printf "%d\n", $1 * 1000}' | sort -n > "$work/$tag.times"
  for c in 0 1 2 3; do
    a=$((first + c * per))
    for ((i = a + WARM; i < a + per; i++)); do
      grep -q "\"name\": \"fresh-$id-$i\"" "$work/$tag-body-$i" 2> /dev/null && echo
    done
  done | wc -l > "$work/$tag.right"
}

# measure N LIMIT: N requests for fresh products through the edge, from the
# office, on four warm connections (the WARM requests each first are left
# out). It first asks 3 a connection: if their median is already over twice
# LIMIT (ms), it stops there and says so (a broken chain answers in seconds,
# and waiting for 200 of those proves nothing more). Leaves in $work:
#   times   each timed request, in ms, sorted     right   answers that held the right product
#   asked   how many were timed                   early   "yes" when it stopped early
# Check commands remove $work themselves (rm -rf "$work").
measure() {
  local n=$1 limit=$2 per id total
  work=$(mktemp -d /tmp/chk-lat.XXXXXX)
  per=$((WARM + n / 4))
  total=$((4 * (WARM + 3) + 4 * per))
  id=$(fresh "$total")
  _round "$id" short 1 $((WARM + 3))
  if [[ $(pct 50 "$work/short.times") -gt $((2 * limit)) ]]; then
    cp "$work/short.times" "$work/times"
    cp "$work/short.right" "$work/right"
    echo yes > "$work/early"
  else
    _round "$id" long $((4 * (WARM + 3) + 1)) "$per"
    cp "$work/long.times" "$work/times"
    cp "$work/long.right" "$work/right"
    echo no > "$work/early"
  fi
  wc -l < "$work/times" | tr -d ' ' > "$work/asked"
  forget "$id" "$total"
}

# served_by K: who answered K requests for product 1 through the edge, on
# one connection, one name a line in the order they came. Read from the
# answer's body, which the API writes, never from the X-Served-By header,
# which the learner's edge could add (a second X-Served-By made one server
# look like two, 2026-12-14).
served_by() {
  on office curl -s -m 10 "$SITE/product/1?[1-$1]" 2> /dev/null \
    | grep -o '"served_by": "[^"]*"' | cut -d'"' -f4
}

# served_by_of URL: who answered one request from the office, from the
# answer's body (nothing when no product came back).
served_by_of() {
  on office curl -s -m 10 "$1" 2> /dev/null | grep -o '"served_by": "[^"]*"' | cut -d'"' -f4
}

# median_now N LIMIT: measure's median, alone, with its files removed. For
# budget-check, which runs it only when a sheet gets as far as its total.
median_now() {
  measure "$1" "$2" > /dev/null 2>&1
  pct 50 "$work/times"
  rm -rf "$work"
}

# edge_traffic: captures on the edge, on every one of its cables to the API
# servers at once, while six requests cross from the office (enough to reach
# every server in rotation). Prints two counts: all the TCP packets seen, and
# those outside port 8443. A capture that saw nothing can't vouch for anything,
# so a check refuses a total of 0.
edge_traffic() {
  local cap dump i total other
  cap=$(mktemp /tmp/chk-cap.XXXXXX)
  on edge timeout 15 /usr/local/lib/dslab/chk-tcpdump -Z root -U -i any -nn -w "$cap" \
    'tcp and (net 10.0.1.0/24 or net 10.0.2.0/24 or net 10.0.3.0/24)' > /dev/null 2>&1 &
  dump=$!
  sleep 1
  for i in 1 2 3 4 5 6; do on office curl -s -m 10 -o /dev/null "$SITE/product/$i"; done
  sleep 0.3
  kill "$dump" 2> /dev/null
  wait "$dump" 2> /dev/null
  total=$(/usr/local/lib/dslab/chk-tcpdump -nn -r "$cap" 2> /dev/null | wc -l)
  other=$(/usr/local/lib/dslab/chk-tcpdump -nn -r "$cap" 'not port 8443' 2> /dev/null | wc -l)
  rm -f "$cap"
  echo "$total $other"
}
