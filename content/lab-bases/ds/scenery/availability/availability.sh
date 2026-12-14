# availability.sh: the check helpers of csa.ds.availability's pair labs
# (office, lb running HAProxy, app1 and app2 running shop-app). A check
# starts with:   . /usr/local/lib/dslab/availability.sh
# It reads HAProxy's real state through lb's runtime API, the app servers'
# own counters, and real answers from the office. dslib.sh (and with it the
# network base's checklib.sh) comes with it. Adapted from
# csa.net.load-balancing's lbcheck.sh, whose labs these build on.
. /usr/local/lib/dslab/dslib.sh

APP1=10.0.1.11:8080
APP2=10.0.1.12:8080
BUDGET=/home/learner/budget.av

# api COMMAND: HAProxy's answer to one runtime API command, or nothing.
api() { echo "$1" | on lb socat -t 2 stdio /run/haproxy/admin.sock 2> /dev/null; }

# servers: one line a server in "show stat", found by address, whatever the
# learner called the backend and the servers:
#   ADDRESS STATUS CHKDOWN BACKEND SERVER
# (STATUS is UP, DOWN, MAINT, or "no check" written no-check.)
servers() {
  api "show stat" | awk -F, '
    NR == 1 { for (i = 1; i <= NF; i++) { h = $i; sub(/^# /, "", h); col[h] = i }; next }
    NF > 1 && $2 != "FRONTEND" && $2 != "BACKEND" {
      s = $col["status"]; gsub(/ /, "-", s)
      print $col["addr"], s, $col["chkdown"] + 0, $1, $2
    }'
}

# status ADDRESS: the server's status (several lines if it is in several
# backends); downs ADDRESS: how many times it has gone from UP to DOWN.
status() { servers | awk -v a="$1" '$1 == a {print $2}' | sort -u | tr '\n' ' ' | sed 's/ $//'; }
downs() { servers | awk -v a="$1" '$1 == a {n += $3} END {print n + 0}'; }

# haproxy_ready: waits up to about 15 s after a boot until HAProxy on lb
# answers its runtime API. A unit that has failed isn't waited for.
haproxy_ready() {
  local i
  for i in $(seq 1 15); do
    api "show info" | grep '^Pid:' > /dev/null && return 0
    case $(systemctl is-active haproxy@lb) in activating | reloading) ;; *) [ "$i" -ge 3 ] && break ;; esac
    sleep 1
  done
  api "show info" | grep '^Pid:' > /dev/null
}

# running_is_saved: the HAProxy running now was started (or reloaded) after
# its configuration file last changed, so it runs what the file says. To
# the hundredth of a second, not the second: HAProxy's own Start_time_sec
# can't tell an edit from a start in the same second (a file edited just
# after a boot looked loaded). The worker's start comes from its
# /proc/PID/stat (clock ticks since boot) against /proc/uptime.
running_is_saved() {
  local pid started changed
  pid=$(api "show info" | awk -F': ' '$1 == "Pid" {print $2}')
  [ -n "$pid" ] && [ -r "/proc/$pid/stat" ] || return 1
  started=$(awk -v hz="$(getconf CLK_TCK)" -v now="$(date +%s.%N)" -v up="$(cut -d' ' -f1 /proc/uptime)" \
    '{ printf "%.3f", now - up + $22 / hz }' "/proc/$pid/stat")
  changed=$(on lb stat -c %.3Y /etc/haproxy/haproxy.cfg)
  awk -v s="$started" -v c="$changed" 'BEGIN { exit !(s >= c) }'
}

# wait_up SECONDS ADDRESS...: waits up to SECONDS until every one is UP.
wait_up() {
  local limit=$1 i a ok
  shift
  for i in $(seq 1 $((limit * 4))); do
    ok=1
    for a in "$@"; do [ "$(status "$a")" = UP ] || ok=; done
    [ -n "$ok" ] && return 0
    sleep 0.25
  done
  return 1
}

# Each app server's own counts: health checks it was sent, and the users'
# requests it answered.
checks_seen() { on "$1" cat /run/shop/checks 2> /dev/null || echo 0; }
served() { on "$1" cat /run/shop/served 2> /dev/null || echo 0; }

# served_by: which server answered one request from the office, or the
# HTTP status when none did.
served_by() {
  on office curl -s --max-time 2 -o /dev/null -D - -w 'status=%{http_code}\n' http://10.0.9.1/ | tr -d '\r' | awk -F': ' '
    tolower($1) == "x-served-by" {who = $2}
    /^status=/ {code = substr($0, 8)}
    END {if (who != "" && code == "200") print who; else print "status-" code}'
}

# freeze / thaw: stop app1's program where it stands, or let it run on
# (SIGSTOP, SIGCONT): the machine still accepts connections and nothing
# answers them, as a hung server does.
freeze() { systemctl kill -s STOP shop-app@app1; }
thaw() { systemctl kill -s CONT shop-app@app1 2> /dev/null; }

ms() { echo $(($(date +%s%N) / 1000000)); }

# switch_test LIMIT: hangs app1 and measures how long HAProxy takes to send
# the users to app2, from the last health check app1 answered (its
# /run/shop/checks was written as that check arrived, and can't be written
# once the program is frozen). That is the slowest case the settings allow,
# a server that hangs just after a good check, so the result doesn't depend
# on when the freeze fell. It gives up LIMIT seconds after that check. Then
# it lets app1 run on and waits for both servers to be up again.
# Prints "SECONDS WHO": the seconds with one decimal (or "over"), and who
# answered the office once app1 was out (app2, or what came back instead).
# Prints a sentence and returns 1 when the test can't start.
switch_test() {
  local limit=$1 last now took="" who=""
  haproxy_ready || { echo "HAProxy on lb isn't running"; return 1; }
  wait_up 8 "$APP1" "$APP2" || { echo "app1 and app2 aren't both up before the test (app1 $(status $APP1), app2 $(status $APP2))"; return 1; }
  trap thaw EXIT
  freeze
  last=$(on app1 date -r /run/shop/checks +%s%3N 2> /dev/null) || last=$(ms)
  while :; do
    now=$(ms)
    case $(status "$APP1") in
      DOWN*) took=$((now - last)); break ;;
    esac
    [ $((now - last)) -gt $((limit * 1000)) ] && break
    sleep 0.1
  done
  [ -n "$took" ] && who=$(served_by)
  thaw
  trap - EXIT
  wait_up 10 "$APP1" "$APP2" > /dev/null
  if [ -n "$took" ]; then
    echo "$((took / 1000)).$((took % 1000 / 100)) ${who:-nobody}"
  else
    echo "over ${who:-nobody}"
  fi
}

# hiccup_test: switches on app1's hiccup (one health check in four answered
# 503 at once, starting with the next) until app1 has had two checks, and
# says "forgiven" if app1 never went DOWN for it, or what happened.
hiccup_test() {
  local seen before t0
  haproxy_ready || { echo "HAProxy on lb isn't running"; return; }
  wait_up 8 "$APP1" || { echo "app1 isn't up before the test (it is $(status $APP1))"; return; }
  seen=$(checks_seen app1)
  before=$(downs "$APP1")
  trap 'on app1 rm -f /run/shop/hiccup' EXIT
  on app1 touch /run/shop/hiccup
  t0=$(ms)
  while [ "$(checks_seen app1)" -lt $((seen + 2)) ]; do
    [ $(($(ms) - t0)) -gt 12000 ] && { echo "in 12 seconds HAProxy sent app1 fewer than two health checks"; return; }
    sleep 0.2
  done
  sleep 0.3
  on app1 rm -f /run/shop/hiccup
  trap - EXIT
  if [ "$(downs "$APP1")" -gt "$before" ]; then
    echo "one failed health check in four took the active server out of rotation"
  else
    echo forgiven
  fi
}

# standby_test: 20 requests from the office. Says "standing-by" if app1
# answered every one, and the servers' own counts agree (app1's rose by 20,
# app2's by none), or what happened instead.
standby_test() {
  local a1 a2 who n1 n2
  haproxy_ready || { echo "HAProxy on lb isn't running"; return; }
  wait_up 8 "$APP1" "$APP2" || { echo "app1 and app2 aren't both up (app1 $(status $APP1), app2 $(status $APP2))"; return; }
  a1=$(served app1)
  a2=$(served app2)
  who=$(for i in $(seq 1 20); do served_by; done | sort | uniq -c | awk '{printf "%s%s %s", (NR > 1 ? ", " : ""), $2, $1}')
  n1=$(($(served app1) - a1))
  n2=$(($(served app2) - a2))
  if [ "$who" = "app1 20" ] && [ "$n1" -eq 20 ] && [ "$n2" -eq 0 ]; then
    echo standing-by
  else
    echo "20 requests from the office were answered by: $who (app1 counted $n1, app2 $n2)"
  fi
}

# steady_test: standby_test and hiccup_test at once. While app1 fails one
# health check in four (starting with the next), the office asks every
# quarter of a second until app1 has had two checks, then 10 times more.
# Says "steady" if app1 never went DOWN, answered every request, and the
# servers' own counts agree (app2 answered none), or what happened instead.
steady_test() {
  local seen before a1 a2 t0 who n1 n2 n=0
  haproxy_ready || { echo "HAProxy on lb isn't running"; return; }
  wait_up 8 "$APP1" "$APP2" || { echo "app1 and app2 aren't both up (app1 $(status $APP1), app2 $(status $APP2))"; return; }
  seen=$(checks_seen app1)
  before=$(downs "$APP1")
  a1=$(served app1)
  a2=$(served app2)
  trap 'on app1 rm -f /run/shop/hiccup' EXIT
  on app1 touch /run/shop/hiccup
  t0=$(ms)
  who=$(
    while [ "$(checks_seen app1)" -lt $((seen + 2)) ] && [ $(($(ms) - t0)) -le 12000 ]; do served_by; sleep 0.25; done
    for i in $(seq 1 10); do served_by; done
  )
  on app1 rm -f /run/shop/hiccup
  trap - EXIT
  [ "$(checks_seen app1)" -ge $((seen + 2)) ] || { echo "in 12 seconds HAProxy sent app1 fewer than two health checks"; return; }
  n=$(echo "$who" | grep -c .)
  who=$(echo "$who" | sort | uniq -c | awk '{printf "%s%s %s", (NR > 1 ? ", " : ""), $2, $1}')
  n1=$(($(served app1) - a1))
  n2=$(($(served app2) - a2))
  if [ "$(downs "$APP1")" -gt "$before" ]; then
    echo "one failed health check in four took the active server out of rotation"
  elif [ "$who" = "app1 $n" ] && [ "$n1" -eq "$n" ] && [ "$n2" -eq 0 ]; then
    echo steady
  else
    echo "$n requests from the office were answered by: $who (app1 counted $n1, app2 $n2)"
  fi
}

# av ARGS...: the budget checker on the learner's budget, as the learner
# runs it; av_ref PART REF [--quiet]: with the lab's reference on its input.
av() { av-check "$1" "$BUDGET"; }
av_ref() { echo "$2" | av-check "$1" "$BUDGET" - $3; }
