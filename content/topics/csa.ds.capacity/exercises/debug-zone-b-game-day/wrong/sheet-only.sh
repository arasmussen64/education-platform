# fails: fleet-matches-plan
# The plan corrected, and the fleet left as it was: one server a zone.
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
