# fails: untracked-dropped
# Wrong: instead of connection tracking, a rule accepts whatever arrives
# from source port 9100. The monitor's replies get in, and so does anyone
# who picks 9100 as their own source port: from the office,
# `nc -p 9100 shop.internal 5432` reaches the database.
sudo tee /etc/nftables.conf > /dev/null <<'RULES'
#!/usr/sbin/nft -f
flush ruleset
table inet filter {
	chain input {
		type filter hook input priority filter; policy drop;
		iif lo accept
		tcp sport 9100 accept
		tcp dport { 22, 8080 } accept
		udp dport 53 accept
	}
	chain forward {
		type filter hook forward priority filter; policy drop;
	}
	chain output {
		type filter hook output priority filter; policy accept;
	}
}
RULES
sudo nft -f /etc/nftables.conf
sudo systemctl enable nftables
