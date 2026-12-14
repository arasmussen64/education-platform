# replication.sh: csa.ds.replication's check helpers (scenery, root's).
# A check starts with:   . /usr/local/lib/dslab/replication.sh
# It loads dslib.sh (and so checklib.sh) and the lab's own story,
# /usr/local/lib/dslab/replication.story, which names the business:
#   LEADER     the machine that leads as the lab is delivered (db1)
#   LEADER_IP  the address the order desk writes to it at
#   DB, ROLE   the business's database, and the desk's role in it, whose
#              password is ROLE-lab-pw
#   TABLE      the business's table (orders, bookings, tickets)
# Every helper asks the real system; none changes what the learner made.
. /usr/local/lib/dslab/dslib.sh
# shellcheck source=/dev/null
. /usr/local/lib/dslab/replication.story

# marker: a number no earlier check used, for desk_check.
marker() { echo $(($(date +%s%N) / 1000)); }

# as_desk SECONDS HOST SQL: SQL as the order desk's role, from the app
# machine over the network, as the desk sends it. Its status is psql's, or
# 124 when it was not answered within SECONDS.
as_desk() {
  local s=$1 host=$2
  shift 2
  timeout "$s" ip netns exec app env PGPASSWORD="$ROLE-lab-pw" PGCONNECT_TIMEOUT=2 \
    psql -X -At -q -h "$host" -U "$ROLE" -d "$DB" -c "$*" > /dev/null 2>&1
}

# write_marker SECONDS: one write of a new marker through the leader as the desk;
# prints the marker, and returns as as_desk does.
write_marker() {
  local n
  n=$(marker)
  echo "$n"
  as_desk "$1" "$LEADER_IP" "insert into desk_check (n) values ($n)"
}

# has_marker M N: M's database holds marker N.
has_marker() { [[ $(pg "$1" -d "$DB" "select count(*) from desk_check where n = $2") == 1 ]]; }

# streaming M NAME...: M shows every standby NAME streaming from it.
streaming() {
  local m=$1 s
  shift
  for s in "$@"; do
    [[ $(pg "$m" "select count(*) from pg_stat_replication where application_name = '$s' and state = 'streaming'") == 1 ]] || return 1
  done
}

# in_recovery M: t (a standby), f (it leads), or nothing (not answering).
in_recovery() { pg "$1" 'select pg_is_in_recovery()'; }

# acks_in SECONDS: receipts the order desk wrote in that many seconds,
# counted in the checks' own copy of the receipts.
acks_in() {
  local a b
  a=$(wc -l < /var/lib/lab-checks/acked)
  sleep "$1"
  b=$(wc -l < /var/lib/lab-checks/acked)
  echo $((b - a))
}

# lost_on M: confirmed orders M's table doesn't hold. The receipts are read
# first: read the other way round, an order confirmed in between would count
# as lost. Prints nothing when M doesn't answer.
lost_on() {
  local tmp ids
  tmp=$(mktemp -d)
  sort /var/lib/lab-checks/acked > "$tmp/acked"
  ids=$(pg "$1" -d "$DB" "select id from $TABLE") || { rm -rf "$tmp"; return 1; }
  [[ -n $ids ]] || { rm -rf "$tmp"; return 1; }
  echo "$ids" | sort > "$tmp/have"
  comm -23 "$tmp/acked" "$tmp/have" | wc -l
  rm -rf "$tmp"
}

# number_in FILE: the first whole number in the learner's FILE, read as the
# learner (it must be theirs to read), or nothing.
number_in() {
  runuser -u learner -- cat "$1" 2> /dev/null | grep -oE '[0-9]+' | head -n 1
}

# restore_links M:IF...: mends each line.
restore_links() {
  local l
  for l in "$@"; do netlab link "${l%%:*}" "${l#*:}" restore > /dev/null 2>&1; done
}

# write_while_cut SECONDS M:IF...: cuts each line named (both ways), writes
# a new marker through the leader as the desk with SECONDS to be answered, and
# mends the lines (in an EXIT trap too). Its status is as_desk's: 0 when the
# write was acknowledged, 124 when it was not answered in time.
write_while_cut() {
  local s=$1 rc l
  shift
  # shellcheck disable=SC2064 # the lines are fixed now
  trap "restore_links $*" EXIT
  for l in "$@"; do netlab link "${l%%:*}" "${l#*:}" cut > /dev/null; done
  sleep 0.5
  write_marker "$s" > /dev/null
  rc=$?
  restore_links "$@"
  trap - EXIT
  return $rc
}

# median_wait_ms: how long a commit waits for the standbys the leader
# names, in ms: the middle of 21 commits that wait for them, less the
# middle of 21 that don't, taken in turn in one session as the desk, from
# the app machine; nothing when the writes were not taken within 20 s. Both
# kinds wait for the leader's own disk, which on a busy computer can take
# tens of ms, so the difference is the wait alone. Those that wait ask for
# remote_write: the standbys must receive the commit, not flush it, so a
# standby's busy disk doesn't count either (with other labs running, a
# standby's flush alone took 20 to 50 ms, and a whole commit 15 to 55).
median_wait_ms() {
  local n i times w l
  n=$(marker)
  times=$(for ((i = 1; i <= 21; i++)); do
    echo "set synchronous_commit = remote_write;"
    echo "insert into desk_check (n) values ($((n + 2 * i)));"
    echo "set synchronous_commit = local;"
    echo "insert into desk_check (n) values ($((n + 2 * i + 1)));"
  done | (echo '\timing on'; cat) \
    | timeout 20 ip netns exec app env PGPASSWORD="$ROLE-lab-pw" PGCONNECT_TIMEOUT=2 \
      psql -X -At -q -h "$LEADER_IP" -U "$ROLE" -d "$DB" 2> /dev/null \
    | awk '/^Time:/ {k++; if (k % 4 == 2) print "w", $2; else if (k % 4 == 0) print "l", $2}')
  w=$(echo "$times" | awk '$1 == "w" {print $2}' | sort -n | sed -n 11p)
  l=$(echo "$times" | awk '$1 == "l" {print $2}' | sort -n | sed -n 11p)
  [[ -n $w && -n $l ]] || return 1
  awk -v w="$w" -v l="$l" 'BEGIN {printf "%.1f\n", w - l}'
}

# desk_flows: the order desk had 50 or more orders confirmed in 2 seconds,
# trying for up to 16 s (after a cut the desk first clears what queued).
desk_flows() {
  local i
  for ((i = 0; i < 8; i++)); do
    [[ $(acks_in 2) -ge 50 ]] && return 0
  done
  return 1
}
