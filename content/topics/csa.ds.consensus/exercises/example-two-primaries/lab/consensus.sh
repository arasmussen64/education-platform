# consensus.sh: the checks' helpers for csa.ds.consensus's labs (etcd 3.4.30
# on lab-base-ds). A check sets STORE (the machines that may run a member)
# and sources this file. Every helper asks the real system and changes
# nothing the learner made; the ones that cut a link or switch a machine
# off say so, and restore() puts it back.
. /usr/local/lib/dslab/dslib.sh

# ipof M: M's address on its first cable.
ipof() { ip -n "$1" -4 -o addr show dev eth0 2> /dev/null | awk '{split($4, a, "/"); print a[1]; exit}'; }

# ec M ARGS...: etcdctl on M, against M's own client address, 2 s at most.
ec() {
  local m=$1
  shift
  timeout 8 ip netns exec "$m" /usr/local/lib/netlab/lab-enter "$m" \
    etcdctl --endpoints="http://$(ipof "$m"):2379" --dial-timeout=2s --command-timeout=2s "$@" 2> /dev/null
}

# view M: the store as M's member sees it, "CLUSTERID ip:kind ..." sorted,
# where kind is voter, learner or unstarted (added, never joined); nothing
# when M runs no member or it doesn't answer.
view() {
  systemctl is-active -q "etcd@$1" || return 0
  ec "$1" member list -w json | python3 -c '
import json, re, sys
try:
    d = json.load(sys.stdin)
except Exception:
    raise SystemExit
out = []
for m in d.get("members", []):
    ip = re.sub(r"^https?://|:\d+$", "", (m.get("peerURLs") or ["?"])[0])
    kind = "unstarted" if not m.get("name") else "learner" if m.get("isLearner") else "voter"
    out.append(ip + ":" + kind)
print(d["header"]["cluster_id"], " ".join(sorted(out)))'
}

# members: the machines of STORE that are voting members of the store the
# first answering machine sees, by their addresses (any member names do).
members() {
  local m v=""
  for m in $STORE; do
    v=$(view "$m")
    [[ -n $v ]] && break
  done
  [[ -n $v ]] || return 1
  for m in $STORE; do
    case " $v " in *" $(ipof "$m"):voter "*) echo -n "$m " ;; esac
  done
}

# healthy M...: every member named answers a health check (which needs a
# leader and a quorum behind it).
healthy() {
  local m
  for m in "$@"; do ec "$m" endpoint health > /dev/null || return 1; done
}

# wait_healthy SECONDS M...: true once every member named is healthy; the
# seconds it took are in WAITED either way.
wait_healthy() {
  local t0 end
  t0=$(date +%s.%N)
  end=$(($(date +%s) + $1))
  shift
  until healthy "$@"; do
    if [[ $(date +%s) -ge $end ]]; then
      WAITED=$(since "$t0")
      return 1
    fi
    sleep 0.5
  done
  WAITED=$(since "$t0")
}
since() { awk -v a="$1" -v b="$(date +%s.%N)" 'BEGIN { printf "%.1f", b - a }'; }

# write_ok M...: a write through any of the members named succeeds within
# 15 s by the clock; the seconds it took are in WAITED.
write_ok() {
  local t0 end m
  t0=$(date +%s.%N)
  end=$(($(date +%s) + 15))
  while [[ $(date +%s) -lt $end ]]; do
    for m in "$@"; do
      if ec "$m" put chk/probe "$RANDOM" > /dev/null; then
        WAITED=$(since "$t0")
        [[ $(date +%s) -le $end ]]
        return
      fi
    done
    sleep 0.3
  done
  WAITED=$(since "$t0")
  return 1
}

# refuses M...: a write through each member named fails (all tried at once,
# each given 3 s, so a member that can't reach a quorum has time to say so).
refuses() {
  local m pids=() took=0
  for m in "$@"; do
    (timeout 8 ip netns exec "$m" /usr/local/lib/netlab/lab-enter "$m" \
      etcdctl --endpoints="http://$(ipof "$m"):2379" --command-timeout=3s put chk/minority x > /dev/null 2>&1 && exit 1; exit 0) &
    pids+=($!)
  done
  for m in "${pids[@]}"; do wait "$m" || took=1; done
  return $took
}

# timings M: "HEARTBEAT ELECTION" in ms, as M's running member logged them
# when this run of its service started (etcd counts the election timeout in
# whole heartbeats, rounded down, and logs what it runs with).
timings() {
  local inv
  inv=$(systemctl show -p InvocationID --value "etcd@$1")
  [[ -n $inv ]] || return 0
  journalctl _SYSTEMD_INVOCATION_ID="$inv" -o cat --no-pager 2> /dev/null \
    | awk '/embed: heartbeat = /{h=$NF} /embed: election = /{e=$NF} END{sub("ms","",h); sub("ms","",e); if (h != "") print h, e}'
}
# file_timings M: what M's file asks for, as etcd would run it (its
# defaults are 100 and 1000; the election rounded down to whole heartbeats).
file_timings() {
  awk -F': *' '$1=="heartbeat-interval"{h=$2+0} $1=="election-timeout"{e=$2+0}
    END{h=(h==0?100:h); e=(e==0?1000:e); print h, int(e/h)*h}' "/etc/netns/$1/etcd/etcd.conf.yml"
}

# Cuts and power, undone by restore (put it in an EXIT trap).
CUT_LEGS=""
OFF_MACHINES=""
cut_leg() { netlab link "$1" "$2" cut > /dev/null && CUT_LEGS+="$1:$2 "; }
power_off() { netlab power "$1" off > /dev/null && OFF_MACHINES+="$1 "; }
restore() {
  local l m
  for l in $CUT_LEGS; do netlab link "${l%%:*}" "${l#*:}" restore > /dev/null 2>&1; done
  for m in $OFF_MACHINES; do netlab power "$m" on > /dev/null 2>&1; done
  CUT_LEGS=""
  OFF_MACHINES=""
}
