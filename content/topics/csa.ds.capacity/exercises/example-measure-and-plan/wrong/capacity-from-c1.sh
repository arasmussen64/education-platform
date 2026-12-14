# fails: plan-and-fleet
# The capacity taken from the one-at-a-time test (19 a second): that is
# how long one request takes, not what a server can do.
mkdir -p ~/example
cat > ~/example/plan.est <<'SHEET'
given    peak       120 requests/s        the shop's busiest hour
given    limit      70 %                  no server busier than this at the peak
given    zones      3 zone
given    lost       1 zone                ride out any one zone lost
measured per_server 19 requests/s/server  hey one at a time straight at a1
calc usable     13.3 requests/s/server   = per_server * limit / 100
calc need       9.023 server             = peak / usable
calc left       2 zone                   = zones - lost
calc per_zone   5 server/zone            = ceil(need / left)
calc servers    15 server                = per_zone * zones
answer per-zone per_zone
answer servers  servers
SHEET
