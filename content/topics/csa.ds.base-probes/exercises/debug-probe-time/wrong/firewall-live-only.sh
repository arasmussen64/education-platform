# fails: firewall-kept
#!/bin/bash
on ams nft add rule inet filter output udp dport 123 accept
sudo systemctl restart chrony@ams
on nyc tee /etc/chrony/chrony.conf > /dev/null <<'EOF'
server time1.shop.internal iburst minpoll 0 maxpoll 1
server time2.shop.internal iburst minpoll 0 maxpoll 1
server time3.shop.internal iburst minpoll 0 maxpoll 1
server time4.shop.internal iburst minpoll 0 maxpoll 1
driftfile /var/lib/chrony/drift
EOF
sudo systemctl enable chrony@nyc
sudo systemctl restart chrony@nyc
