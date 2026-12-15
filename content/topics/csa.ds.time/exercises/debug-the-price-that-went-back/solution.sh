#!/bin/bash
# The reference fix. "on M tee FILE <<'EOF2'" writes the lines up to the
# line EOF2 into FILE, on machine M.
#
# 1. ams could reach no time server ("^?" beside each, Reach 0): its
#    firewall's output chain drops everything it doesn't list, and NTP
#    (UDP port 123) to the four time servers wasn't listed.
on ams tee /etc/nftables.conf > /dev/null <<'EOF2'
#!/usr/sbin/nft -f
# ams's firewall. Hardened in March: nothing leaves this server that isn't listed.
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
# 2. nyc asked one time server, time2, and time2 is 3 s fast. One source
#    can't be checked; with all four, time2 is outvoted (chrony marks it x).
on nyc tee /etc/chrony/chrony.conf > /dev/null <<'EOF2'
# Time sync for nyc. The lab asks every second or two; a real server asks
# every 64 to 1024 seconds (minpoll 6, maxpoll 10).
server time1.shop.test iburst minpoll 0 maxpoll 1
server time2.shop.test iburst minpoll 0 maxpoll 1
server time3.shop.test iburst minpoll 0 maxpoll 1
server time4.shop.test iburst minpoll 0 maxpoll 1
driftfile /var/lib/chrony/drift
EOF2
# 3. nyc's time sync wasn't switched on at boot, so after every reboot nyc
#    ran on its hardware clock, 2 s slow.
sudo systemctl enable chrony@nyc
sudo systemctl restart chrony@nyc
