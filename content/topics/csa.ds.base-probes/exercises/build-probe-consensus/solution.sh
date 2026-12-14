#!/bin/bash
# Shared by solution.sh and wrong/*.sh in this prototype: conf MACHINE "MEMBERS..." [HB EL] writes one member's file.
declare -A IP=([a1]=10.7.1.11 [a2]=10.7.1.12 [a3]=10.7.1.13 [b1]=10.7.2.11 [b2]=10.7.2.12 [b3]=10.7.2.13 [c1]=10.7.3.11)
conf() { local m=$1 ic="" x; for x in $2; do ic+="$x=http://${IP[$x]}:2380,"; done
  { cat <<X
name: $m
data-dir: /var/lib/etcd
listen-peer-urls: http://${IP[$m]}:2380
initial-advertise-peer-urls: http://${IP[$m]}:2380
listen-client-urls: http://${IP[$m]}:2379,http://127.0.0.1:2379
advertise-client-urls: http://${IP[$m]}:2379
initial-cluster: ${ic%,}
initial-cluster-state: new
initial-cluster-token: booking-store
X
  [ -n "${3:-}" ] && echo "heartbeat-interval: $3" && echo "election-timeout: $4"; } | on $m tee /etc/etcd/etcd.conf.yml > /dev/null; }
up() { local m u=""; for m in "$@"; do u+="etcd@$m "; done; sudo systemctl ${EN:-enable --now} $u; }
ready() { for i in $(seq 1 60); do on $1 etcdctl put booking/ready yes --command-timeout=3s > /dev/null 2>&1 && return; sleep 1; done; }
# Five members, two at each big site and one at the third; timings for 120 ms links.
M="a1 a2 b1 b2 c1"; for m in $M; do conf $m "$M" 100 1500; done; up $M; ready a1
