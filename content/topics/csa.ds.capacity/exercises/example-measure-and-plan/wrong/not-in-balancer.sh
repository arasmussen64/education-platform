# fails: plan-and-fleet
# The three new servers started for good, and the balancer never told:
# it still sends to a1, b1 and c1 only.
mkdir -p ~/example
cat > ~/example/plan.est <<'SHEET'
given    peak       120 requests/s        the shop's busiest hour
given    limit      70 %                  no server busier than this at the peak
given    zones      3 zone
given    lost       1 zone                ride out any one zone lost
measured per_server 76 requests/s/server  hey with 32 at once straight at a1
calc usable     53.2 requests/s/server   = per_server * limit / 100
calc need       2.256 server             = peak / usable
calc left       2 zone                   = zones - lost
calc per_zone   2 server/zone            = ceil(need / left)
calc servers    6 server                 = per_zone * zones
answer per-zone per_zone
answer servers  servers
SHEET
sudo systemctl enable --now shop-api@a2 shop-api@b2 shop-api@c2
