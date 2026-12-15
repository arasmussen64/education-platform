netlab show
until on ams chronyc -c tracking 2> /dev/null | awk -F, '$14 == "Normal" && $12 < 0.001 { ok = 1 } END { exit !ok }'; do sleep 1; done
on ams chronyc tracking
mkdir -p ~/example
until on ams chronyc -c tracking 2> /dev/null | awk -F, '$14 == "Normal" && $12 < 0.001 { s = $5 < 0 ? -$5 : $5; printf "%.2f\n", (s + $12 + $11 / 2) * 1000; ok = 1 } END { exit !ok }' > ~/example/ams-bound.txt; do sleep 1; done
cat ~/example/ams-bound.txt
on ams chronyc sources
date; on nyc date
on nyc chronyc tracking
shop-price ams kettle 12
sleep 3
shop-price nyc kettle 15
sleep 2
shop-price kettle
journalctl -u postgres@ams | grep -A1 CONFLICT | tail -n 2 | tee ~/example/conflict.txt
sudo systemctl enable --now chrony@nyc
sleep 8
journalctl -u chrony@nyc -u clock-follow@nyc | grep -E 'wrong by [0-9]|stepped by' | head -n 2
on nyc chronyc tracking
shop-price ams toaster 30
sleep 3
shop-price nyc toaster 35
sleep 2
shop-price toaster
cat > ~/example/kettle.txt <<'EOF2'
machines ams nyc
event a1 ams local    1  1,0
event a2 ams send m1  2  2,0
event a3 ams recv m2  6  3,3
event n1 nyc recv m1  3  2,1
event n2 nyc local    4  2,2
event n3 nyc send m2  5  2,3
order a1 n2
EOF2
clock-check reads ~/example/kettle.txt
