# dslib.sh: the check helpers every Module 5 lab on lab-base-ds shares.
# A check starts with:   . /usr/local/lib/dslab/dslib.sh
# (which loads the network base's checklib.sh first, so on, wait_for, json,
# tcp_state, capture, nft_saved, sysctl_saved and intact are all there).
# Each helper asks the real system; none changes what the learner made.
# A helper that belongs to one topic's scenery stays in that topic's own
# file beside this one (/usr/local/lib/dslab/<topic>.sh), sourced after it.
. /usr/local/lib/netlab/checklib.sh

# --- Waiting -------------------------------------------------------------------

# wait_until TRIES COMMAND...: tries COMMAND every half second, TRIES times.
# For something that settles in under a few seconds (a write reaching a
# standby, a consumer catching up). Keep TRIES / 2 under the check's limit.
wait_until() {
  local n=$1 i
  shift
  for ((i = 0; i < n; i++)); do
    "$@" > /dev/null 2>&1 && return 0
    sleep 0.5
  done
  return 1
}

# newid [PREFIX]: a value no run has used: PREFIX and 8 hex digits. Hex, so
# it never starts with "-" (Module 4's finding).
newid() { echo "${1:-}$(od -An -N4 -tx1 /dev/urandom | tr -d ' \n')"; }

# --- The journal ---------------------------------------------------------------

# cursor: a mark in the journal now; journal_since CURSOR UNIT... prints the
# lines those units wrote after it (journalctl --since counts the same
# second twice; a cursor doesn't).
cursor() { journalctl -n 0 --show-cursor | sed -n 's/^-- cursor: //p'; }
journal_since() {
  local c=$1 u args=()
  shift
  for u in "$@"; do args+=(-u "$u"); done
  journalctl --after-cursor "$c" "${args[@]}" -o cat --no-pager
}

# requests_by_second UNIT CURSOR: from the shop API's access log (one line a
# request, "caller method path status ms"), how many requests UNIT answered
# in each second since CURSOR, one "SECONDS COUNT" a line.
requests_by_second() {
  journalctl --after-cursor "$2" -u "$1" -o short-unix --no-pager \
    | awk 'NF >= 6 && $(NF) ~ /^[0-9]+$/ {split($1, t, "."); n[t[1]]++} END {for (s in n) print s, n[s]}' | sort -n
}

# --- Services --------------------------------------------------------------------

# running UNIT: active now and enabled, so it is there after a reboot too.
running() {
  [[ $(systemctl is-active "$1" 2> /dev/null) == active ]] \
    && [[ $(systemctl is-enabled "$1" 2> /dev/null) == enabled ]]
}

# with_scenery_stopped UNIT [UNIT...] -- COMMAND...: stops scenery services
# (never one the learner configures), runs COMMAND, and starts them again in
# an EXIT trap whatever happens, waiting until each is active. For a check
# that must see what the system does while a part is gone; it comes last in
# checks.yaml, as a check that cuts a link does (ADR-0018, third amendment).
# With one unit the "--" may be left out (UNIT COMMAND...).
with_scenery_stopped() {
  local units=() status u list
  if [[ " $* " == *" -- "* ]]; then
    while [[ $1 != -- ]]; do
      units+=("$1")
      shift
    done
  else
    units=("$1")
  fi
  shift
  list=""
  for u in "${units[@]}"; do list+=" '$u'"; done
  # shellcheck disable=SC2064 # the units are fixed now
  trap "systemctl start$list; for u in$list; do for _ in \$(seq 1 40); do systemctl is-active --quiet \"\$u\" && break; sleep 0.25; done; done" EXIT
  systemctl stop "${units[@]}"
  status=0
  "$@" || status=$?
  return $status
}

# tool_intact PATH SHA256: the file is the one the lab shipped. A paper lab's
# first check runs it on its checker (a learner with sudo could replace it).
tool_intact() {
  python3 -c 'import hashlib, sys
sys.exit(hashlib.sha256(open(sys.argv[1], "rb").read()).hexdigest() != sys.argv[2])' "$1" "$2" 2> /dev/null
}

# --- PostgreSQL ------------------------------------------------------------------

# pg MACHINE [-d DB] SQL: one bare answer from M's database, as postgres over
# the machine's own socket (so it answers even when every connection a role
# may have is in use, and whatever the access file says about the network).
pg() {
  local m=$1 db=postgres
  shift
  if [[ $1 == -d ]]; then db=$2; shift 2; fi
  timeout 10 ip netns exec "$m" /usr/local/lib/netlab/lab-enter "$m" \
    runuser -u postgres -- psql -X -At -q -d "$db" -c "$*" 2> /dev/null
}

# pg_ready MACHINE: M's database accepts connections.
pg_ready() { [[ $(pg "$1" 'select 1') == 1 ]]; }

# mended PRIMARY STANDBY...: after a cut is restored, wait (up to 20 s) until
# every standby has flushed the primary's position at the moment of asking.
# TCP can wait seconds before it sends again over a mended path, so a check
# that cuts twice waits for this between the cuts (the replication brief).
mended() {
  local p=$1 lsn s i
  shift
  lsn=$(pg "$p" 'select pg_current_wal_lsn()')
  for ((i = 0; i < 40; i++)); do
    local behind=0
    for s in "$@"; do
      [[ $(pg "$p" "select coalesce(bool_and(flush_lsn >= '$lsn'), false) from pg_stat_replication where application_name = '$s'") == t ]] || behind=1
    done
    [[ $behind == 0 ]] && return 0
    sleep 0.5
  done
  return 1
}

# --- Valkey ------------------------------------------------------------------------

# vk MACHINE ARGS...: valkey-cli on M against its own server (3 s at most).
vk() {
  local m=$1
  shift
  timeout 3 ip netns exec "$m" valkey-cli "$@" 2> /dev/null
}

# --- etcd --------------------------------------------------------------------------

# etcd_state M: "leader TERM", "follower TERM", "noleader TERM" or "down",
# asked of M about itself, so a cut-off member still answers.
etcd_state() {
  on "$1" etcdctl endpoint status -w json --command-timeout=1s 2> /dev/null | python3 -c '
import json, sys
try:
    s = json.load(sys.stdin)[0]["Status"]
except Exception:
    print("down")
    raise SystemExit
me = s["header"]["member_id"]
lead = s.get("leader", 0)
print(("leader" if lead == me else "follower" if lead else "noleader"), s.get("raftTerm", 0))'
}
# etcd_leaders M...: the machines that say they lead, each with its term.
etcd_leaders() {
  local m s
  for m in "$@"; do
    s=$(etcd_state "$m")
    [[ ${s%% *} == leader ]] && echo "$m ${s#* }"
  done
  return 0
}
# etcd_healthy M...: every member named answers a health check.
etcd_healthy() {
  local m
  for m in "$@"; do on "$m" etcdctl endpoint health --command-timeout=2s > /dev/null 2>&1 || return 1; done
}

# --- NATS --------------------------------------------------------------------------

# nats_on M ARGS...: the nats command on M (its context: the server on M).
nats_on() {
  local m=$1
  shift
  timeout 10 ip netns exec "$m" /usr/local/lib/netlab/lab-enter "$m" nats "$@"
}

# --- Measuring ---------------------------------------------------------------------

# pct P FILE: the Pth percentile of a sorted file of numbers, by nearest rank.
pct() {
  local n rank
  n=$(wc -l < "$2")
  [[ $n -gt 0 ]] || { echo 999999; return; }
  rank=$(((n * $1 + 99) / 100))
  sed -n "${rank}p" "$2"
}

# netem_as_built: prints every delay or loss that is no longer the one the
# topology gave it (nothing when all are as built).
netem_as_built() {
  local m dev rest live want_delay want_loss
  grep '^netem ' /etc/netlab/topology | while read -r _ m dev rest; do
    live=$(on "$m" tc qdisc show dev "$dev" | head -n 1)
    want_delay=$(echo "$rest" | sed -n 's/.*delay \([0-9]*\)ms.*/\1/p')
    want_loss=$(echo "$rest" | sed -n 's/.*loss \([0-9.]*\)%.*/\1/p')
    echo "$live" | grep -q "netem .*delay ${want_delay}ms" || { echo "$m $dev: $live"; continue; }
    if [[ -n $want_loss ]]; then
      echo "$live" | grep -q "loss ${want_loss}%" || echo "$m $dev: $live"
    else
      echo "$live" | grep -q loss && echo "$m $dev: $live"
    fi
  done
}

# clock_offset M: M's clock minus the real time, in seconds, read from the
# offset its libfaketime adds (a machine without a clock of its own: 0).
clock_offset() {
  if [[ -s /etc/netns/$1/faketimerc ]]; then tr -d ' \t\r\n' < "/etc/netns/$1/faketimerc"; else echo 0; fi
}
# chrony_synced M: M's chronyd is synchronised to a server.
chrony_synced() { on "$1" chronyc -c tracking 2> /dev/null | awk -F, '$14 == "Normal" && $3 > 0 && $3 < 16 {ok = 1} END {exit !ok}'; }
