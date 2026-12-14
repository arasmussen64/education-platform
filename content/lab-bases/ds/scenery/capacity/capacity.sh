# capacity.sh: the check helpers of csa.ds.capacity's fleet labs. A check
# starts with:
#   . /usr/local/lib/dslab/capacity.sh
# which loads concurrency.sh (the shop API's helpers: load, below,
# api_ready), dslib.sh and the network base's checklib.sh first. The fleet:
# office 10.0.9.2; the balancer lb (HAProxy, backend "api", the shop's
# address 10.0.9.10 on port 80); nine API machines a1-a3, b1-b3, c1-c3 in
# three zones, zone a behind lb's eth1 (10.1.1.0/24), b eth2, c eth3, each
# server at 10.1.Z.1N:8000. Each helper asks the real system; none changes
# what the learner made, except zone_cut, which a check undoes in an EXIT
# trap (zone_mend).
. /usr/local/lib/dslab/concurrency.sh

FLEET="a1 a2 a3 b1 b2 b3 c1 c2 c3"

# stat_csv: HAProxy's own table of the running balancer ("show stat").
stat_csv() { on lb sh -c 'echo "show stat" | socat -t 2 stdio /run/haproxy/admin.sock' 2> /dev/null; }

# in_balancer: the running balancer's servers in backend api, sorted, one
# line ("a1 a2 b1 ..."), whatever their state.
in_balancer() { stat_csv | awk -F, '$1 == "api" && $2 != "BACKEND" && $2 != "FRONTEND" {print $2}' | sort | tr '\n' ' ' | sed 's/ $//'; }

# up_servers: those of them HAProxy has UP and sends to (status UP, active).
up_servers() { stat_csv | awk -F, '$1 == "api" && $2 != "BACKEND" && $2 != "FRONTEND" && $18 == "UP" && $20 == "1" {print $2}' | sort | tr '\n' ' ' | sed 's/ $//'; }

# running_servers: the shop API machines whose shop-api@M is active and
# enabled (so it comes back after a restart).
running_servers() {
  local m out=()
  for m in $FLEET; do running "shop-api@$m" && out+=("$m"); done
  echo "${out[*]}"
}

# saved_servers: the server lines of the balancer's own file, by name.
saved_servers() { awk '$1 == "server" {print $2}' /etc/netns/lb/haproxy/haproxy.cfg | sort | tr '\n' ' ' | sed 's/ $//'; }

# per_zone LIST: "A B C", how many of LIST are in zone a, b and c.
per_zone() { echo "$1" | tr ' ' '\n' | awk '/^a/ {a++} /^b/ {b++} /^c/ {c++} END {print a + 0, b + 0, c + 0}'; }

# wait_all_up: wait (up to 10 s by the clock) until every server the
# running balancer lists is UP; prints the UP list either way. Each look
# asks the balancer, which takes a moment, so the limit is the clock's,
# not a count of tries.
wait_all_up() {
  local end=$((SECONDS + 10)) table
  while :; do
    table=$(stat_csv)
    [[ -n $table ]] && echo "$table" | awk -F, '$1 == "api" && $2 != "BACKEND" && $2 != "FRONTEND" {n++; if ($18 == "UP" && $20 == "1") u++} END {exit !(n > 0 && n == u)}' && break
    ((SECONDS >= end)) && break
    sleep 0.5
  done
  up_servers
}

# servers_as_set_up M...: each running server is the program as delivered,
# with the settings its file gives (the delivered file's are WORKERS=1,
# THREADS=4, SHOP_MEAN_MS=50): its Gunicorn's command line and environment.
# Prints the first that isn't, or nothing.
servers_as_set_up() {
  local m pid
  for m in "$@"; do
    pid=$(systemctl show -p MainPID --value "shop-api@$m")
    [[ -n $pid && $pid != 0 && -r /proc/$pid/cmdline ]] || { echo "$m"; return; }
    tr '\0' ' ' < "/proc/$pid/cmdline" | grep -q -- "--workers 1 --threads 4 " || { echo "$m"; return; }
    tr '\0' '\n' < "/proc/$pid/environ" | grep -qx 'SHOP_MEAN_MS=50' || { echo "$m"; return; }
  done
}

# zone_if Z: lb's interface for zone Z (a eth1, b eth2, c eth3).
zone_if() { case $1 in a) echo eth1 ;; b) echo eth2 ;; c) echo eth3 ;; esac; }

# zone_cut Z: the zone is lost: nothing crosses between lb and zone Z
# (netlab link lb IF cut). Then waits (up to 15 s by the clock) until HAProxy has marked
# every server of zone Z DOWN, so no request is sent into the dead zone.
# Returns 1 if they are not all DOWN by then. A check calls zone_mend Z in
# an EXIT trap.
zone_cut() {
  local end=$((SECONDS + 15))
  netlab link lb "$(zone_if "$1")" cut > /dev/null 2>&1
  while ((SECONDS < end)); do
    stat_csv | awk -F, -v z="$1" '$1 == "api" && substr($2, 1, 1) == z && $18 !~ /^DOWN/ {n++} END {exit n > 0}' && return 0
    sleep 0.5
  done
  return 1
}

# zone_mend Z [UP]: the zone back, and wait (up to 15 s by the clock) until the servers
# that were UP before (UP, as up_servers printed it) are UP again.
zone_mend() {
  local end=$((SECONDS + 15))
  netlab link lb "$(zone_if "$1")" restore > /dev/null 2>&1
  [[ -n ${2:-} ]] || return 0
  while ((SECONDS < end)); do
    [[ $(up_servers) == "$2" ]] && return 0
    sleep 0.5
  done
  return 1
}

# threads_of M: the threads M's running shop API has (its Gunicorn's
# --threads), or 1. mean_ms_of M: the mean wait its program was started
# with (SHOP_MEAN_MS in its environment), or 50.
threads_of() {
  local pid
  pid=$(systemctl show -p MainPID --value "shop-api@$1")
  tr '\0' ' ' < "/proc/$pid/cmdline" 2> /dev/null | sed -n 's/.*--threads \([0-9]*\).*/\1/p' | grep . || echo 1
}
mean_ms_of() {
  local pid
  pid=$(systemctl show -p MainPID --value "shop-api@$1")
  tr '\0' '\n' < "/proc/$pid/environ" 2> /dev/null | sed -n 's/^SHOP_MEAN_MS=\([0-9.]*\)$/\1/p' | grep . || echo 50
}

# served_since CURSOR: the requests to /order the API machines answered
# since CURSOR that came through the balancer (the caller is one of lb's
# zone addresses), one line a server: "MACHINE COUNT".
served_since() {
  journalctl --after-cursor "$1" -u 'shop-api@*' -o short-unix --no-pager \
    | awk '$4 ~ /^10\.1\.[123]\.1$/ && $6 == "/order" {split($3, u, "["); n[substr(u[1], index(u[1], "@") + 1)]++}
           END {for (m in n) print m, n[m]}'
}

# carried RATE SECONDS: loadtest through the balancer at RATE a second for
# SECONDS. Prints "ok: ..." when no request failed, the servers' own logs
# answered nearly every request (so nothing else answered for them), and no
# server was more than 70% busy, else what it saw. How busy a server was is
# its utilization, the concurrency topic's: the requests it took a second ×
# its program's mean time for one ÷ its threads (Little's law on its
# threads). It rests on counts in the servers' own logs, so a busy machine
# can't move it. The mean time is printed for the learner and judged by
# nothing: on a busy machine it moves with the CPU.
carried() {
  local c out sent ok failed mean total=0 worst="" top=0 m n busy
  c=$(cursor)
  out=$(load "$1" "$2" http://10.0.9.10/order)
  read -r sent ok failed mean <<< "$out"
  sleep 1
  while read -r m n; do
    [[ -n $m ]] || continue
    total=$((total + n))
    busy=$(awk -v n="$n" -v s="$2" -v ms="$(mean_ms_of "$m")" -v t="$(threads_of "$m")" 'BEGIN {printf "%d", 100 * n * ms / (1000 * s * t) + 0.5}')
    if ((busy > top)); then top=$busy worst=$m; fi
  done <<< "$(served_since "$c")"
  if [[ $failed != 0 ]]; then
    echo "$failed of $sent requests failed (mean ${mean} ms)"
  elif ((total * 100 < sent * 95)); then
    echo "the shop's servers answered only $total of the $sent requests; the rest never reached them"
  elif ((top > 70)); then
    echo "every request was answered (mean ${mean} ms), but $worst was $top% busy"
  else
    echo "ok: $ok of $sent answered, mean ${mean} ms, the busiest server $top% busy ($worst)"
  fi
}

# office_best_rate: the most requests a second any API server answered to
# /order sent straight from the office (caller 10.0.9.2, not through the
# balancer), averaged over its best 3 seconds in a row (a second with none
# counts 0), as a whole number. A load test with many at once gives a
# server's capacity, about 75; one request at a time about 19; none, 0.
office_best_rate() {
  journalctl -u 'shop-api@*' -o short-unix --no-pager \
    | awk '$4 == "10.0.9.2" && $6 == "/order" {split($1, t, "."); split($3, u, "["); c[u[1] " " t[1]]++}
           END {for (k in c) print k, c[k]}' \
    | awk '{n[$1, $2] = $3; if (!($1 in lo) || $2 < lo[$1]) lo[$1] = $2; if ($2 > hi[$1]) hi[$1] = $2}
           END {for (m in lo) for (s = lo[m]; s <= hi[m]; s++) {w = n[m, s] + n[m, s + 1] + n[m, s + 2]; if (w > best) best = w}
                printf "%d\n", best / 3}'
}
