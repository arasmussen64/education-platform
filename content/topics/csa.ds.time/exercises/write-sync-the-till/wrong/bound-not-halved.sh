# fails: bound-saved
# Everything right, and the bound worked out with the whole round trip,
# not half of it.
on till tee /etc/chrony/chrony.conf > /dev/null <<'EOF2'
server time1.shop.test iburst minpoll 0 maxpoll 1
server time2.shop.test iburst minpoll 0 maxpoll 1
server time3.shop.test iburst minpoll 0 maxpoll 1
server time4.shop.test iburst minpoll 0 maxpoll 1
driftfile /var/lib/chrony/drift
EOF2
sudo systemctl enable --now chrony@till
sleep 10
until on till chronyc -c tracking 2> /dev/null | awk -F, '$14 == "Normal" && $12 < 0.003 { ok = 1 } END { exit !ok }'; do sleep 1; done
on till chronyc -c tracking | awk -F, '{ s = $5 < 0 ? -$5 : $5; printf "%.1f\n", (s + $12 + $11) * 1000 }' > ~/till/bound.txt
