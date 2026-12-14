# The tracker's plan for next season, and the fleet it asks for.
#
# 1. What one server can do: many requests at once, straight at a1 (not
#    through the balancer), until its answers a second stop rising. With
#    32 at once a1 gives about 76 a second: its capacity. (One at a time it
#    gives only about 19: that measures how long one request takes.)
on office hey -z 5s -c 32 http://10.1.1.11:8000/order
# 2. How long a lookup takes today at today's peak, through the balancer:
#    loadtest's mean_ms, about 57.
loadtest 100 5
# 3. The sheet, with the numbers those two runs printed (yours will differ
#    a little). Next season's peak is 140 a second; each server may do 70%
#    of 76, 53.2; that is 2.63 servers' worth, and with any one zone lost
#    the two zones left must carry it all, 1.32 each, so 2 in every zone,
#    6 in all. In flight at the balancer: 140 a second x 0.057 s = 8.
#    "cat > FILE <<'SHEET' ... SHEET" writes the lines between the two
#    SHEETs into FILE; in the lab you type them with nano ~/plan.est.
cat > ~/plan.est <<'SHEET'
# The tracker's capacity plan for next year's peak season.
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
sheet-check reads ~/plan.est
sheet-check sums ~/plan.est
# 4. Two servers in each zone: start the second of each, for good.
sudo systemctl enable --now shop-api@a2 shop-api@b2 shop-api@c2
# 5. The balancer sends to them too: their lines at the end of its file
#    (the backend api block), then a reload. In the lab:
#    on lb nano /etc/haproxy/haproxy.cfg
on lb tee -a /etc/haproxy/haproxy.cfg > /dev/null <<'CFG'
    server a2 10.1.1.12:8000 check
    server b2 10.1.2.12:8000 check
    server c2 10.1.3.12:8000 check
CFG
sudo systemctl reload haproxy@lb
