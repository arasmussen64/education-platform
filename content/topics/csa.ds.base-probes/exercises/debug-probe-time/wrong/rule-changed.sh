# fails: replication-kept
#!/bin/bash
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
on nyc tee /etc/chrony/chrony.conf > /dev/null <<'EOF'
server time1.shop.internal iburst minpoll 0 maxpoll 1
server time2.shop.internal iburst minpoll 0 maxpoll 1
server time3.shop.internal iburst minpoll 0 maxpoll 1
server time4.shop.internal iburst minpoll 0 maxpoll 1
driftfile /var/lib/chrony/drift
EOF
sudo systemctl enable chrony@nyc
sudo systemctl restart chrony@nyc
for m in ams nyc; do on $m psql -h 127.0.0.1 -U postgres -d shop -q -c "alter system set pglogical.conflict_resolution = 'apply_remote'" -c 'select pg_reload_conf()' > /dev/null; done
