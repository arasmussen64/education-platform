# fails: untracked-dropped
# Wrong: instead of connection tracking, every TCP packet that isn't an
# opening packet (a bare SYN) is accepted, which is how firewalls guessed
# at replies before they kept a table. The monitor's replies get in, and
# so does any packet made to look like one, whether or not a connection
# exists.
sudo tee /etc/nftables.conf > /dev/null <<'RULES'
#!/usr/sbin/nft -f
flush ruleset
table inet filter {
	chain input {
		type filter hook input priority filter; policy drop;
		iif lo accept
		tcp dport { 22, 8080 } accept
		udp dport 53 accept
		tcp flags & (fin | syn | rst | ack) != syn accept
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
