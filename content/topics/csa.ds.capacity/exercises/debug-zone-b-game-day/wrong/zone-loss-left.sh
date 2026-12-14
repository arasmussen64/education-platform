# fails: plan-answers
# The capacity measured again on /order and b2 put right, and the plan still
# spreads the need over all three zones: it never loses one.
cat > ~/plan.est <<'SHEET'
# The shop's capacity plan for this season. Sam, October; corrected.
given    peak       140 requests/s        this season's busiest hour
given    limit      70 %                  no server busier than this
given    zones      3 zone
measured per_server 76 requests/s/server  hey with 32 at once straight at a1, on /order

calc usable     53.2 requests/s/server   = per_server * limit / 100
calc need       2.632 server             = peak / usable
calc per_zone   1 server/zone            = ceil(need / zones)
calc servers    3 server                 = per_zone * zones

answer per-zone  per_zone
answer servers   servers
SHEET
on b2 sed -i 's/^THREADS=1$/THREADS=4/' /etc/shop/api.conf
sudo systemctl enable --now shop-api@a2 shop-api@b2 shop-api@c2
on lb tee -a /etc/haproxy/haproxy.cfg > /dev/null <<'CFG'
    server a2 10.1.1.12:8000 check
    server b2 10.1.2.12:8000 check
    server c2 10.1.3.12:8000 check
CFG
sudo systemctl reload haproxy@lb
