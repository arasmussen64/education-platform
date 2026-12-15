# fails: till-in-sync
# The clock put right by hand, in the file that holds its offset, and the
# servers listed, but time sync never started: nothing keeps it right.
on till tee /etc/chrony/chrony.conf > /dev/null <<'EOF2'
server time1.shop.test iburst minpoll 0 maxpoll 1
server time2.shop.test iburst minpoll 0 maxpoll 1
server time3.shop.test iburst minpoll 0 maxpoll 1
server time4.shop.test iburst minpoll 0 maxpoll 1
driftfile /var/lib/chrony/drift
EOF2
echo +0 | sudo tee /etc/netns/till/faketimerc > /dev/null
