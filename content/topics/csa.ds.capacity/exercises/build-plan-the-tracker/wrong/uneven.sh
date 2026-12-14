# fails: fleet-matches-plan
# Six servers, as the plan says, but three in zone a, two in b and one in
# c: losing zone a then takes half the fleet.
sudo systemctl enable --now shop-api@a2 shop-api@a3 shop-api@b2
on lb tee -a /etc/haproxy/haproxy.cfg > /dev/null <<'CFG'
    server a2 10.1.1.12:8000 check
    server a3 10.1.1.13:8000 check
    server b2 10.1.2.12:8000 check
CFG
sudo systemctl reload haproxy@lb
