# degradation.sh: the check helpers of csa.ds.degradation's shop labs. A
# check starts
#   . /usr/local/lib/dslab/dslib.sh; . /usr/local/lib/dslab/degradation.sh
# The shop: office (the customers), edge (nginx's front door, shop.test, its
# gateway on 127.0.0.1:8080 and shop-web), svc (the parts, dep@ROLE) and
# flags (flagd@flags). Every helper asks the running shop; none changes what
# the learner made. A check that takes a part away puts it back in an EXIT
# trap: a hung part with "back", a stopped one through dslib's
# with_scenery_stopped.

# The parts' ports on svc.
port_of() {
  case $1 in
    catalog) echo 8081 ;;
    recs) echo 8082 ;;
    reviews) echo 8083 ;;
    auth) echo 8084 ;;
    orders) echo 8085 ;;
  esac
}

# page N: a customer opens /product/N from the office (8 s at most); sets
# CODE, SECS (seconds, as curl gives them) and BODY.
page() {
  local out f
  f=$(mktemp)
  out=$(on office curl -s -m 8 -o "$f" -w '%{http_code} %{time_total}' "http://shop.test/product/$1")
  CODE=${out% *}
  SECS=${out#* }
  BODY=$(cat "$f" 2> /dev/null)
  rm -f "$f"
}

# made: the catalog block's data-made stamp in BODY (the second the catalog
# made that copy), or nothing.
made() { grep -o 'data-made="[0-9]*"' <<< "$BODY" | grep -o '[0-9]*'; }

# under SECS LIMIT: true when SECS < LIMIT.
under() { awk -v s="$1" -v l="$2" 'BEGIN { exit !(s < l) }'; }

# up ROLE: waits (10 s at most) until the part takes connections on svc,
# after a start or a SIGCONT.
up() {
  local p i
  p=$(port_of "$1")
  for i in $(seq 1 40); do
    on edge nc -z -w 1 svc.shop.test "$p" > /dev/null 2>&1 && return 0
    sleep 0.25
  done
  return 1
}

# hang ROLE: the part stops answering but still takes connections, as a
# stuck process does (SIGSTOP). The check calls "trap 'back ROLE' EXIT" first.
hang() { systemctl kill -s SIGSTOP "dep@$1"; }

# back ROLE: the part as the scenery had it: running and answering.
back() {
  systemctl kill -s SIGCONT "dep@$1" 2> /dev/null
  systemctl start "dep@$1"
  up "$1"
}

# fresh_n: a product number no check has asked for (from the clock, so it is
# new after a restart too: the edge's copies survive one).
fresh_n() { echo $((($(date +%s%N) / 1000) % 900000 + 100000)); }

# settle: waits (5 s at most) until the flag file has been still for 2
# seconds, so flagd, which notices a change within about half a second, has
# read it. A check that reads a flag calls it first: the contract runs the
# checks the moment a fix has written the file.
settle() {
  local f=/etc/netns/flags/flagd/flags.json i
  for i in $(seq 1 10); do
    [ $(($(date +%s) - $(stat -c %Y "$f"))) -ge 2 ] && return 0
    sleep 0.5
  done
}

# flag NAME: the value flagd gives NAME, asked from the office as shop-web
# asks it (OFREP), or "none" when it gives no value.
flag() {
  on office curl -s -m 3 -X POST -H 'Content-Type: application/json' -d '{}' \
    "http://flags.shop.test:8016/ofrep/v1/evaluate/flags/$1" \
    | json "d.get('value', 'none')" 2> /dev/null
}

# asked ROLE: how many requests the part has answered since it first started
# (its own count, in svc's /run).
asked() { on svc cat "/run/dep/$1.count" 2> /dev/null || echo 0; }
