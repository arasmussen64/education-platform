#!/bin/bash
# The reference fix. "tee FILE <<'EOF'" writes the lines up to the next EOF into FILE.
# 1. ams could not reach any time server: its firewall let no NTP out.
on ams tee /etc/nftables.conf > /dev/null <<'EOF'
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
EOF
sudo systemctl restart nftables@ams
sudo systemctl restart chrony@ams
# 2. nyc trusted one time server, and that one is 3 s wrong. With all four,
#    the wrong one is outvoted.
on nyc tee /etc/chrony/chrony.conf > /dev/null <<'EOF'
server time1.shop.internal iburst minpoll 0 maxpoll 1
server time2.shop.internal iburst minpoll 0 maxpoll 1
server time3.shop.internal iburst minpoll 0 maxpoll 1
server time4.shop.internal iburst minpoll 0 maxpoll 1
driftfile /var/lib/chrony/drift
EOF
# 3. nyc's time sync was not switched on at boot.
sudo systemctl enable chrony@nyc
sudo systemctl restart chrony@nyc
