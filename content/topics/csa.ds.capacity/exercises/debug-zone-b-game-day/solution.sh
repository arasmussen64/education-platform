# The plan and the fleet put right.
#
# Fault 1: the plan's capacity was measured on /livez, the health page,
# which answers at once. A server's capacity is what it does for real work:
# /order, many at once, straight at a1. About 76 a second.
on office hey -z 5s -c 32 http://10.1.1.11:8000/order
# Fault 2: the plan never loses a zone. With any one of three lost, the two
# zones left carry the whole peak: ceil(need / (zones - lost)).
# 140 / (76 x 70%) = 2.63 servers' worth, 1.32 a zone left: 2 in each zone.
# "cat > FILE <<'SHEET' ... SHEET" writes the lines between the two SHEETs
# into FILE; in the lab you edit it with nano ~/plan.est.
cat > ~/plan.est <<'SHEET'
# The shop's capacity plan for this season. Sam, October; corrected.
given    peak       140 requests/s        this season's busiest hour
given    limit      70 %                  no server busier than this
given    zones      3 zone
given    lost       1 zone                the policy: ride out any one zone lost
measured per_server 76 requests/s/server  hey with 32 at once straight at a1, on /order

calc usable     53.2 requests/s/server   = per_server * limit / 100
calc need       2.632 server             = peak / usable
calc left       2 zone                   = zones - lost
calc per_zone   2 server/zone            = ceil(need / left)
calc servers    6 server                 = per_zone * zones

answer per-zone  per_zone
answer servers   servers
SHEET
sheet-check sums ~/plan.est
# Fault 3, which shows once the fleet runs two a zone: b2 was set up with
# one thread, not four like a1, so it holds one order at a time and its
# share of the peak (a sixth, 23 a second) is more than it can answer
# (about 19). Its file made like a1's: on b2 nano /etc/shop/api.conf
on b2 sed -i 's/^THREADS=1$/THREADS=4/' /etc/shop/api.conf
# Two servers in each zone, started for good, and in the balancer's file.
sudo systemctl enable --now shop-api@a2 shop-api@b2 shop-api@c2
on lb tee -a /etc/haproxy/haproxy.cfg > /dev/null <<'CFG'
    server a2 10.1.1.12:8000 check
    server b2 10.1.2.12:8000 check
    server c2 10.1.3.12:8000 check
CFG
sudo systemctl reload haproxy@lb
