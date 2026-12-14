# Helpers for the caching labs' checks (sourced as root on the lab machine).
. /usr/local/lib/netlab/checklib.sh
api_stats() { on office curl -s -m 3 "http://api.shop.internal:8000/admin/stats${1:+?id=$1}"; }
asked() { api_stats "$1" | sed -n 's/^asked=\([0-9]*\).*/\1/p'; }
dbq() { api_stats "$1" | sed -n 's/.* db=\([0-9]*\).*/\1/p'; }
edge_get() { on office curl -s -m 8 -o /dev/null -w '%{http_code}' "http://www.shop.internal/product/$1"; }
# A product nobody has asked for in this lab: 9000 to 9999, each used once.
pick() {
  mkdir -p /var/lib/lab-checks; local f=/var/lib/lab-checks/used n
  touch "$f"
  for _ in $(seq 1 50); do
    n=$(( 9000 + RANDOM % 1000 ))
    grep -qx "$n" "$f" || { echo "$n" >> "$f"; echo "$n"; return; }
  done
}
price_at() { on office curl -s -m 5 "$1" | sed -n 's/.*"price": "\([0-9.]*\)".*/\1/p'; }
