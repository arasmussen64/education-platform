# fails: walkthrough-done
# nyc's time sync mended, the bound and the conflict right, and the
# diagram's pair ordered by the commit times, which came from clocks 8 s
# apart: nyc's write "first".
mkdir -p ~/example
until on ams chronyc -c tracking 2> /dev/null | awk -F, '$14 == "Normal" && $12 < 0.001 { ok = 1 } END { exit !ok }'; do sleep 1; done
until on ams chronyc -c tracking 2> /dev/null | awk -F, '$14 == "Normal" && $12 < 0.001 { s = $5 < 0 ? -$5 : $5; printf "%.2f\n", (s + $12 + $11 / 2) * 1000; ok = 1 } END { exit !ok }' > ~/example/ams-bound.txt; do sleep 1; done
shop-price ams kettle 12
sleep 3
shop-price nyc kettle 15
sleep 2
journalctl -u postgres@ams | grep -A1 CONFLICT | tail -n 2 > ~/example/conflict.txt
sudo systemctl enable --now chrony@nyc
cat > ~/example/kettle.txt <<'EOF2'
machines ams nyc
event a1 ams local    1  1,0
event a2 ams send m1  2  2,0
event a3 ams recv m2  6  3,3
event n1 nyc recv m1  3  2,1
event n2 nyc local    4  2,2
event n3 nyc send m2  5  2,3
order n2 a1
EOF2
