# fails: plan-per-zone fleet-matches-plan
# A plan for all three zones up: the need spread over every zone, so one
# server a zone, and the fleet left as it was delivered.
cat > ~/plan.est <<'SHEET'
given    peak       100 requests/s        today's busiest hour
given    growth     40 %                  more by next peak season
given    limit      70 %                  no server busier than this
given    zones      3 zone
measured per_server 76 requests/s/server  hey with 32 at once straight at a1 for 5 seconds
measured latency    57 ms                 loadtest 100 5 through the balancer, its mean_ms
calc peak_next  140 requests/s           = peak * (100 + growth) / 100
calc usable     53.2 requests/s/server   = per_server * limit / 100
calc need       2.632 server             = peak_next / usable
calc per_zone   1 server/zone            = ceil(need / zones)
calc servers    3 server                 = per_zone * zones
calc in_flight  7.98 requests            = peak_next * latency / 1000
answer per-zone  per_zone
answer servers   servers
answer in-flight in_flight
SHEET
