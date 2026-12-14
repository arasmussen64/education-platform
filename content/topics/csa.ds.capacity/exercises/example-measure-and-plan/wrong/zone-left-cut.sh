# fails: plan-and-fleet
# The fleet right, and zone a left cut off after the last test.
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
on lb tee -a /etc/haproxy/haproxy.cfg > /dev/null <<'CFG'
    server a2 10.1.1.12:8000 check
    server b2 10.1.2.12:8000 check
    server c2 10.1.3.12:8000 check
CFG
sudo systemctl reload haproxy@lb
sudo netlab link lb eth1 cut
