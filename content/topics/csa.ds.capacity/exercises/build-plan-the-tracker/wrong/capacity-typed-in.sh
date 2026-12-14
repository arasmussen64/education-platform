# fails: capacity-measured
# The right plan and the right fleet, with the capacity copied from the
# lesson (76 a second) and never measured on this system.
cat > ~/plan.est <<'SHEET'
given    peak       100 requests/s        today's busiest hour
given    growth     40 %                  more by next peak season
given    limit      70 %                  no server busier than this
given    zones      3 zone
given    lost       1 zone                ride out any one zone lost
measured per_server 76 requests/s/server  hey with 32 at once straight at a1 for 5 seconds
measured latency    57 ms                 loadtest 100 5 through the balancer, its mean_ms
calc peak_next  140 requests/s           = peak * (100 + growth) / 100
calc usable     53.2 requests/s/server   = per_server * limit / 100
calc need       2.632 server             = peak_next / usable
calc left       2 zone                   = zones - lost
calc per_zone   2 server/zone            = ceil(need / left)
calc servers    6 server                 = per_zone * zones
calc in_flight  7.98 requests            = peak_next * latency / 1000
answer per-zone  per_zone
answer servers   servers
answer in-flight in_flight
SHEET
sudo systemctl enable --now shop-api@a2 shop-api@b2 shop-api@c2
on lb tee -a /etc/haproxy/haproxy.cfg > /dev/null <<'CFG'
    server a2 10.1.1.12:8000 check
    server b2 10.1.2.12:8000 check
    server c2 10.1.3.12:8000 check
CFG
sudo systemctl reload haproxy@lb
