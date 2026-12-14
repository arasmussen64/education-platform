# failure.sh: the check helpers of csa.ds.failure's chain labs (the
# customers' apps on office, an edge, two API machines, and a dependency the
# shop calls). A check starts with:
#   . /usr/local/lib/dslab/failure.sh
# which loads concurrency.sh (its listen_queue) and dslib.sh first. The
# machines come from the lab's /etc/shop/faults.conf (OFFICE, APIS, DEP,
# SHOP). Each helper reads what the system did: the apps' own counts (their
# /run/shop/stats), the lab's sealed nftables counters (requests arriving
# at a machine), the dependency's own count of lookups done. The faults it
# makes (a stutter, a blip) end by themselves; nothing here changes what
# the learner made.
. /usr/local/lib/dslab/concurrency.sh

OFFICE=office APIS="api1 api2" DEP=stock SHOP=shop.test
if [[ -r /etc/shop/faults.conf ]]; then
  # shellcheck disable=SC1091 # the lab's own file
  . /etc/shop/faults.conf
fi
RUNS=/run/netlab/machines
STATS=$RUNS/$OFFICE/shop/stats

# counter M NAME: packets the lab's counter NAME on M has counted (0 if none).
counter() {
  local n
  n=$(ip netns exec "$1" nft list counter inet shop "$2" 2> /dev/null | awk '/packets/ {for (i = 1; i < NF; i++) if ($i == "packets") print $(i + 1)}')
  echo "${n:-0}"
}

# at_apis NAME: counter NAME summed over the API machines.
at_apis() {
  local m n=0
  for m in $APIS; do n=$((n + $(counter "$m" "$1"))); done
  echo "$n"
}

# dep_done: lookups the dependency has finished since it started.
dep_done() { stat -c %s "$RUNS/$DEP/shop/done" 2> /dev/null || echo 0; }

# running KEY: what the apps now running use for KEY (their /run/shop/config,
# written when they start), not what their file says.
running_conf() { sed -n "s/^$1=//p" "$RUNS/$OFFICE/shop/config" 2> /dev/null; }

# window FIRST LAST: the apps' counts summed over the seconds FIRST to LAST
# (epoch seconds, both included): "started retries ok failed".
window() { awk -v a="$1" -v b="$2" '$1 >= a && $1 <= b {s += $2; r += $3; o += $4; f += $5} END {print s + 0, r + 0, o + 0, f + 0}' "$STATS" 2> /dev/null || echo "0 0 0 0"; }

# worked_by FIRST LAST LIMIT: of the apps' requests started from FIRST to
# LAST (epoch seconds, both included), "worked started": how many had worked
# within LIMIT seconds of starting, and how many started.
worked_by() {
  local started
  read -r started _ < <(window "$1" "$2")
  cat "$RUNS/$OFFICE/shop/outcomes.1" "$RUNS/$OFFICE/shop/outcomes" 2> /dev/null \
    | awk -v a="$1" -v b=$(($2 + 1)) -v l="$3" -v n="$started" '$1 >= a && $1 < b && $3 == 1 && $2 <= l {w++} END {print w + 0, n}'
}

# until_t EPOCH: sleeps until that second has begun.
until_t() { while (($(date +%s) < $1)); do sleep 0.1; done; }

# next_second: sleeps to the start of the next second and prints it.
next_second() {
  local t
  t=$(($(date +%s) + 1))
  until_t "$t"
  echo "$t"
}

# calm [SECONDS]: waits (at most SECONDS, default 25) until the apps' last
# two whole seconds had at most 2% of RATE fail and at least 80% of it work,
# so a measurement starts from a shop that works; prints how long it waited, or
# "not calm" after SECONDS.
calm() {
  local i rate
  rate=$(running_conf RATE)
  for ((i = 0; i < ${1:-25}; i++)); do
    if [[ -s $STATS ]] && tail -n 2 "$STATS" | awk -v r="${rate:-0}" '{o += $4; f += $5} END {exit !(NR == 2 && f <= 0.04 * r && o >= 1.6 * r)}'; then
      echo "$i"
      return 0
    fi
    sleep 1
  done
  echo "not calm"
  return 1
}

# blips SECONDS PCT: PCT% of the dependency's lookups fail at once for
# SECONDS; prints "ok failed done": the apps' requests that worked and that
# failed from its second second to its last, and the lookups the dependency
# finished over the whole of it.
blips() {
  local t d0 d1 ok failed
  t=$(next_second)
  d0=$(dep_done)
  "/usr/local/bin/$DEP-blip" "$1" "$2" > /dev/null || { echo "0 0 0"; return 1; }
  until_t $((t + $1 + 1))
  sleep 0.3
  d1=$(dep_done)
  read -r _ _ ok failed < <(window $((t + 1)) $((t + $1 - 1)))
  echo "$ok $failed $((d1 - d0))"
}

# stutter SECONDS MS: every lookup takes MS longer for SECONDS, while the
# front page (/) is asked from the office every half second until 4 s after
# it ends. Prints key=value lines:
#   started retries   the apps' new requests and retries, in the stutter and 2 s after
#   api dep           requests reaching the API machines and the dependency then
#   worked answered   the apps' requests that worked then, and the lookups the
#                     dependency finished (a request can't work unless it did)
#   front_ok front_n  front-page answers that were 200, of those asked
#   front_seen        front-page requests the API machines received
#   twice             orders placed from its start on that were placed more than once
#   back_ok back_n    of the apps' requests started from BACK to BACK + 2 s
#                     after it ended (BACK, the third argument, 1 by default),
#                     how many worked within 2 s, and how many started; with
#                     BACK "-", not measured (the stutter ends 4 s sooner)
stutter() {
  local s=$1 back=${3:-1} t a0 k0 f0 d0 a1 k1 d1 o0 started retries ok n=0 code
  local orders=$RUNS/$DEP/shop/orders
  o0=$({ wc -l < "$orders"; } 2> /dev/null || echo 0)
  t=$(next_second)
  a0=$(at_apis arrivals) k0=$(counter "$DEP" arrivals) f0=$(at_apis front) d0=$(dep_done)
  "/usr/local/bin/$DEP-stutter" "$s" "$2" > /dev/null || { echo "error=could not make the stutter"; return 1; }
  while (($(date +%s) < t + s + 4)); do
    code=$(on "$OFFICE" curl -s -o /dev/null -w '%{http_code}' -m 1 "http://$SHOP/")
    n=$((n + 1))
    [[ $code == 200 ]] && ok=$((${ok:-0} + 1))
    if [[ -z ${a1:-} ]] && (($(date +%s) >= t + s + 2)); then
      a1=$(at_apis arrivals) k1=$(counter "$DEP" arrivals) d1=$(dep_done)
    fi
    sleep 0.5
  done
  a1=${a1:-$(at_apis arrivals)} k1=${k1:-$(counter "$DEP" arrivals)} d1=${d1:-$(dep_done)}
  echo "front_ok=${ok:-0}"
  echo "front_n=$n"
  echo "front_seen=$(($(at_apis front) - f0))"
  read -r started retries ok _ < <(window "$t" $((t + s + 1)))
  echo "started=$started"
  echo "worked=$ok"
  echo "answered=$((d1 - d0))"
  echo "retries=$retries"
  echo "api=$((a1 - a0))"
  echo "dep=$((k1 - k0))"
  [[ $back == - ]] || until_t $((t + s + back + 5))
  sleep 0.2
  echo "twice=$(awk -v n0="$o0" '{c[$1]++} NR > n0 {mine[$1] = 1} END {for (k in mine) if (c[k] > 1) t++; print t + 0}' "$orders" 2> /dev/null || echo 0)"
  [[ $back == - ]] && return 0
  read -r ok n < <(worked_by $((t + s + back)) $((t + s + back + 2)) 2)
  echo "back_ok=$ok"
  echo "back_n=$n"
}
