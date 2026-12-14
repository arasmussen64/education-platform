# Shared by this lab's checks. Members are asked on themselves.
. /usr/local/lib/netlab/checklib.sh
. /usr/local/lib/dslab/dslib.sh
ALL="a1 a2 a3 b1 b2 b3 c1"
declare -A IP=([a1]=10.7.1.11 [a2]=10.7.1.12 [a3]=10.7.1.13 [b1]=10.7.2.11 [b2]=10.7.2.12 [b3]=10.7.2.13 [c1]=10.7.3.11)
declare -A LEG=([a]=eth1 [b]=eth2 [c]=eth3)
# view M -> "CLUSTERID name:ip:learner|started ..." as M sees the store, or nothing
view() {
  systemctl is-active -q etcd@$1 || return 0
  on "$1" etcdctl member list -w json --command-timeout=2s 2>/dev/null | python3 -c '
import json,sys,re
try: d=json.load(sys.stdin)
except Exception: raise SystemExit
out=[]
for m in d.get("members",[]):
    ip=re.sub(r"^https?://|:\d+$","",(m.get("peerURLs") or ["?"])[0])
    out.append("%s:%s:%s" % (m.get("name","") or "-", ip, "learner" if m.get("isLearner") else "voter"))
print(d["header"]["cluster_id"], " ".join(sorted(out)))'
}
# members -> the machines that are voting, started members of the store the first answering machine sees
members() {
  local m v
  for m in $ALL; do v=$(view $m); [ -n "$v" ] && break; done
  [ -n "$v" ] || return 1
  for m in $ALL; do case " $v " in *" $m:${IP[$m]}:voter "*) echo -n "$m ";; esac; done
}
healthy() { local m; for m in "$@"; do on $m etcdctl endpoint health --command-timeout=2s >/dev/null 2>&1 || return 1; done; }
# Cables back. (Rebased on lab-base-ds: "netlab link ... up" now brings each machine's routes back itself.)
restore() { local l m; for l in eth1 eth2 eth3; do netlab link wan $l up 2>/dev/null; done; for m in $ALL; do netlab link $m eth0 up 2>/dev/null; done; }
# a write through any of the machines named, done within 15 s by the clock
# (P5 probe: WT holds the seconds the write took, for the check to print.)
write_ok() { local t0=$(date +%s.%N) end=$(( $(date +%s) + 15 )) m; while [ $(date +%s) -lt $end ]; do for m in "$@"; do on $m etcdctl put chk/probe "$RANDOM" --command-timeout=2s >/dev/null 2>&1 && { WT=$(since_s $t0); [ $(date +%s) -le $end ]; return; }; done; sleep 0.3; done; WT=$(since_s $t0); return 1; }
since_s() { awk -v a="$1" -v b="$(date +%s.%N)" 'BEGIN { printf "%.1f", b - a }'; }
# running timings of M's etcd: "HEARTBEAT ELECTION" in ms, from what this run of the service logged at its start
timings() {
  local inv; inv=$(systemctl show -p InvocationID --value etcd@$1)
  journalctl _SYSTEMD_INVOCATION_ID="$inv" -o cat --no-pager 2>/dev/null | awk '/embed: heartbeat = /{h=$NF} /embed: election = /{e=$NF} END{sub("ms","",h); sub("ms","",e); print h, e}'
}
# what M's file asks for, as etcd will run it: the election timeout is counted in whole heartbeats, rounded down
file_timings() { awk -F': *' '$1=="heartbeat-interval"{h=$2} $1=="election-timeout"{e=$2} END{h=(h==""?100:h); e=(e==""?1000:e); print h, int(e/h)*h}' /etc/netns/$1/etcd/etcd.conf.yml; }
# wait_healthy SECONDS M...: true once every machine named is healthy, false at the deadline
wait_healthy() { local t0=$(date +%s.%N) end=$(( $(date +%s) + $1 )); shift; until healthy "$@"; do [ $(date +%s) -ge $end ] && { HT=$(since_s $t0); return 1; }; sleep 1; done; HT=$(since_s $t0); }
