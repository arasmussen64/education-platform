# fails: fleet-matches-plan
# The three new servers added to the running balancer through its admin
# socket only: its file still lists three, so a restart of the balancer
# (or of the lab) forgets them.
sudo systemctl enable --now shop-api@a2 shop-api@b2 shop-api@c2
for s in "a2 10.1.1.12" "b2 10.1.2.12" "c2 10.1.3.12"; do
  set -- $s
  on lb sh -c "echo 'add server api/$1 $2:8000 check' | socat stdio /run/haproxy/admin.sock; echo 'enable health api/$1' | socat stdio /run/haproxy/admin.sock; echo 'enable server api/$1' | socat stdio /run/haproxy/admin.sock" > /dev/null
done
