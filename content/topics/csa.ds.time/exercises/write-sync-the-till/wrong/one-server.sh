# fails: till-in-sync
# One time server only: right today, and nothing to check it against the
# day it is wrong.
on till tee /etc/chrony/chrony.conf > /dev/null <<'EOF2'
server time1.shop.test iburst minpoll 0 maxpoll 1
driftfile /var/lib/chrony/drift
EOF2
sudo systemctl enable --now chrony@till
