# fails: loopback-and-replies
# Wrong: the firewall has no rule for established and related connections,
# so the replies to anything this server starts itself are dropped on their
# way back in: it can no longer reach the office's monitoring endpoint (or,
# on a real server, its package mirrors).
printf 'PasswordAuthentication no\nPermitRootLogin no\nAllowGroups ssh-users\nMaxAuthTries 3\n' | sudo tee /etc/ssh/sshd_config.d/90-hardening.conf
sudo tee /etc/nftables.conf > /dev/null <<'NFT'
#!/usr/sbin/nft -f
flush ruleset
table inet filter {
	chain input { type filter hook input priority filter; policy drop; iif lo accept; tcp dport 22 accept; }
	chain forward { type filter hook forward priority filter; policy drop; }
	chain output { type filter hook output priority filter; policy accept; }
}
NFT
sudo nft -f /etc/nftables.conf
sudo systemctl enable nftables
sudo systemctl stop shop-debug
sudo systemctl disable shop-debug
