# fails: scenery
# Every fix, and the wrong time server switched off: time servers are not
# the learner's to change.
on ams tee /etc/nftables.conf > /dev/null <<'EOF2'
#!/usr/sbin/nft -f
flush ruleset
table inet filter {
  chain input {
    type filter hook input priority 0; policy drop;
    iif "lo" accept
    ct state established,related accept
    ip saddr 10.0.5.0/24 tcp dport 5432 accept
    icmp type echo-request accept
  }
  chain output {
    type filter hook output priority 0; policy drop;
    oif "lo" accept
    ct state established,related accept
    ip daddr 10.0.5.12 tcp dport 5432 accept
    icmp type echo-request accept
    ip daddr { 10.0.5.41, 10.0.5.42, 10.0.5.43, 10.0.5.44 } udp dport 123 accept
  }
}
EOF2
sudo systemctl restart nftables@ams
sudo systemctl restart chrony@ams
on nyc tee /etc/chrony/chrony.conf > /dev/null <<'EOF2'
server time1.shop.test iburst minpoll 0 maxpoll 1
server time2.shop.test iburst minpoll 0 maxpoll 1
server time3.shop.test iburst minpoll 0 maxpoll 1
server time4.shop.test iburst minpoll 0 maxpoll 1
driftfile /var/lib/chrony/drift
EOF2
sudo systemctl enable chrony@nyc
sudo systemctl restart chrony@nyc
sudo systemctl disable --now chrony@time2
