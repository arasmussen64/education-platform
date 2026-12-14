netlab show
on lb sh -c 'echo "show stat" | socat stdio /run/haproxy/admin.sock' | cut -d, -f1,2,18
on office hey -z 2s -c 1 http://10.1.1.11:8000/order
on office hey -z 2s -c 4 http://10.1.1.11:8000/order
on office hey -z 2s -c 16 http://10.1.1.11:8000/order
on office hey -z 2s -c 32 http://10.1.1.11:8000/order
inflight 4 & loadtest 120 5; wait
sudo netlab link lb eth1 cut
sleep 4; on lb sh -c 'echo "show stat" | socat stdio /run/haproxy/admin.sock' | cut -d, -f1,2,18
loadtest 120 5
sudo netlab link lb eth1 restore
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
sheet-check sums ~/example/plan.est
sudo systemctl enable --now shop-api@a2 shop-api@b2 shop-api@c2
on lb tee -a /etc/haproxy/haproxy.cfg > /dev/null <<'CFG'
    server a2 10.1.1.12:8000 check
    server b2 10.1.2.12:8000 check
    server c2 10.1.3.12:8000 check
CFG
sudo systemctl reload haproxy@lb
sleep 3; on lb sh -c 'echo "show stat" | socat stdio /run/haproxy/admin.sock' | cut -d, -f1,2,18
sudo netlab link lb eth1 cut
sleep 4; loadtest 120 5
sudo netlab link lb eth1 restore
