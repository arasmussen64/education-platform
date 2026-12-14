# concurrency.sh: the check helpers of the shop API's labs (csa.ds.concurrency,
# and the topics that reuse its scenery). A check starts with:
#   . /usr/local/lib/dslab/concurrency.sh
# which loads dslib.sh (and the network base's checklib.sh) first. Each
# helper asks the real system; none changes what the learner made.
. /usr/local/lib/dslab/dslib.sh

# api_ready HOST:PORT: the shop's API answers /livez from the office (waits
# up to 15 s, since a check may be the first command after a boot).
api_ready() { wait_until 30 on office curl -s -f -m 1 -o /dev/null "http://$1/livez"; }

# load RATE SECONDS [URL]: loadtest's numbers as "sent ok failed mean_ms".
load() { loadtest "$@" | awk '{print $2, $4, $6, $8}'; }

# below A B: A < B, for decimals.
below() { awk -v a="$1" -v b="$2" 'BEGIN {exit !(a + 0 < b + 0)}'; }

# --- The listen queue --------------------------------------------------------

# listen_queue M PORT: connections waiting to be accepted on M's PORT, the
# Recv-Q of its listening socket in ss -ltn (nothing printed: no listener).
listen_queue() { ip netns exec "$1" ss -ltnH "sport = :$2" | awk 'NR == 1 {print $2}'; }

# wait_drained M PORT: wait (up to 20 s) until nothing waits at M's door, so
# a check that measures starts on an empty system.
wait_drained() { wait_until 40 bash -c "[ \"\$(ip netns exec $1 ss -ltnH 'sport = :$2' | awk 'NR == 1 {print \$2}')\" = 0 ]"; }

# at_once HOST:PORT N: N requests that each wait one second, all sent at the
# same moment from the office; prints how many were answered within 1.6 s,
# which is how many the API holds in progress at once (up to N).
at_once() {
  on office bash -c "for i in \$(seq $2); do curl -s -o /dev/null -m 5 -w '%{http_code} %{time_total}\n' http://$1/wait/1000 & done; wait" \
    | awk '$1 == 200 && $2 < 1.6 {n++} END {print n + 0}'
}

# --- PgBouncer and PostgreSQL --------------------------------------------------

# pooler M SQL: one answer from the PgBouncer console on M (127.0.0.1:6432,
# as POOLER_USER, default shop: the ini's admin_users), '|' between columns.
pooler() {
  local m=$1
  shift
  timeout 5 ip netns exec "$m" /usr/local/lib/netlab/lab-enter "$m" \
    psql -X -At -h 127.0.0.1 -p 6432 -U "${POOLER_USER:-shop}" pgbouncer -c "$*" 2> /dev/null
}

# pool_in_effect M DB: the pool size the running pooler gives database DB
# (show databases' pool_size), or nothing when the console doesn't answer.
pool_in_effect() { pooler "$1" 'show databases' | awk -F'|' -v db="$2" '$1 == db {print $6}'; }

# mode_in_effect M DB: the pool mode the running pooler uses for DB: the
# database's own line's, else the [pgbouncer] section's.
mode_in_effect() {
  local own
  own=$(pooler "$1" 'show databases' | awk -F'|' -v db="$2" '$1 == db {print $9}')
  if [ -n "$own" ]; then echo "$own"; else pooler "$1" 'show config' | awk -F'|' '$1 == "pool_mode" {print $2}'; fi
}

# ini_says M DB: what M's /etc/pgbouncer/pgbouncer.ini gives DB when it is
# read again, as "POOL MODE MAX_CLIENT_CONN": the database's own
# pool_size= and pool_mode= on its [databases] line, else the [pgbouncer]
# section's, else PgBouncer's defaults (20, session, 100).
ini_says() {
  python3 - "/etc/netns/$1/pgbouncer/pgbouncer.ini" "$2" << 'EOF'
import re, sys
section, glob, line = "", {}, ""
for raw in open(sys.argv[1], encoding="utf-8", errors="replace"):
    text = raw.split(";")[0].split("#")[0].strip()
    head = re.fullmatch(r"\[(\w+)\]", text)
    if head:
        section = head.group(1).lower()
    elif "=" in text:
        key, value = (part.strip() for part in text.split("=", 1))
        if section == "pgbouncer":
            glob[key.lower()] = value
        elif section == "databases" and key == sys.argv[2]:
            line = value
own = dict(re.findall(r"(\w+)\s*=\s*(\S+)", line))
print(own.get("pool_size", glob.get("default_pool_size", "20")),
      own.get("pool_mode", glob.get("pool_mode", "session")),
      glob.get("max_client_conn", "100"))
EOF
}

# db_conns M ROLE: ROLE's connections open at M's database now.
db_conns() { pg "$1" "select count(*) from pg_stat_activity where usename = '$2'"; }

# fresh_conns M ROLE: those of them opened in the last second. A pooler keeps
# its connections open, so under a steady load through one this is 0; a
# program that connects for each request opens new ones all the time.
fresh_conns() { pg "$1" "select count(*) from pg_stat_activity where usename = '$2' and backend_start > now() - interval '1 second'"; }

# limit_in_effect M: M's max_connections and whether its file now says
# something else that waits for a restart ("30 f": 30, nothing pending).
limit_in_effect() { pg "$1" "select setting || case when pending_restart then ' t' else ' f' end from pg_settings where name = 'max_connections'"; }
