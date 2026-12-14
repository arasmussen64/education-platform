# fails: servers-alike
# b3 run in zone b in place of b2, and b2's file left with one thread: the
# brief says every server is set up as a1 is.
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
sudo systemctl enable --now shop-api@a2 shop-api@b3 shop-api@c2
on lb tee -a /etc/haproxy/haproxy.cfg > /dev/null <<'CFG'
    server a2 10.1.1.12:8000 check
    server b3 10.1.2.13:8000 check
    server c2 10.1.3.12:8000 check
CFG
sudo systemctl reload haproxy@lb
