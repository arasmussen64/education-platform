# The box office, sized for its peak.
#
# A sale holds a thread for its whole 220 ms (100 at the payment service,
# 120 writing): 50 a second x 0.22 s = 11 in progress. At most 70% busy:
# 11 / 0.7 = 15.7, so 16 threads or more; 18 here.
# A sale needs a real database connection only for its 120 ms query, when
# the pooler lends one per transaction: 50 x 0.12 = 6 in progress, and
# 6 / 0.7 = 8.6, so a pool of 9 or more. The seat database's memory holds
# 25 connections; 3 are its reserve and 5 the finance team's, so the API
# may hold 25 - 3 - 5 = 17: a pool of 9 to 17, in transaction mode. 12
# here. A burst of 200 then waits at the API's door and at the pooler, and
# the last is answered in about 3 s.
#
# "tee FILE <<'EOF' ... EOF" writes the lines between the two EOFs into
# FILE; "tee -a" adds them at the end.
on front tee /etc/shop/api.conf > /dev/null <<'CONF'
# The ticket API on front (Gunicorn).
WORKERS=1
THREADS=18
WORKER_CLASS=gthread
SHOP_WORK_MS=100
SHOP_DB_MS=120
SHOP_DSN="host=127.0.0.1 port=6432 dbname=tickets user=tickets"
CONF
on front tee -a /etc/pgbouncer/pgbouncer.ini > /dev/null <<'CONF'
pool_mode = transaction
default_pool_size = 12
CONF
on seats tee /etc/postgresql/16/main/conf.d/limits.conf > /dev/null <<'CONF'
# The seat database's memory holds 25 connections.
max_connections = 25
CONF
sudo systemctl restart postgres@seats
sudo systemctl reload pgbouncer@front
sudo systemctl restart shop-api@front

# The refunds desk: its service time measured one at a time (200 refunds,
# one after another), then its capacity, 1000 / S a second, and the highest
# rate that keeps the mean at or under 250 ms: S / (1 - rate x S) <= 250
# gives rate <= (1 - S / 250) / S. A learner reads hey's "Average" and
# works the sums by hand; this script does both with awk.
s=$(on office hey -n 200 -c 1 http://10.0.9.30:8000/order | awk '/Average:/ {printf "%.1f", $2 * 1000}')
awk -v s="$s" 'BEGIN {
  printf "measured service %s ms/request one at a time with hey, 200 refunds\n", s
  printf "calc capacity %.1f requests/s = 1000 / service\n", 1000 / s
  print  "given target 250 ms/request"
  printf "calc limit %.1f requests/s = (1 - service / target) / service * 1000\n", (1 - s / 250) / s * 1000
  print  "answer capacity capacity"
  print  "answer limit limit"
}' > ~/refunds.est
sheet-check sums ~/refunds.est
