# fails: lamport
# Each event's Lamport time counts only its own site's events: a receive
# never takes the message's count.
cat > ~/transfer/transfer.txt <<'EOF'
machines hq leeds york
event h1 hq local 1 1,0,0
event h2 hq send m1 2 2,0,0
event h3 hq recv m3 3 3,3,3
event h4 hq local 4 4,3,3
event l1 leeds local 1 0,1,0
event l2 leeds recv m1 2 2,2,0
event l3 leeds send m2 3 2,3,0
event y1 york local 1 0,0,1
event y2 york recv m2 2 2,3,2
event y3 york send m3 3 2,3,3
order l1 h4
concurrent y1 l2
order h2 y3
EOF
