#!/bin/bash
# The reference diagram. "cat > FILE <<'EOF'" writes the lines up to the line
# EOF into FILE. A receive takes the bigger of its machine's count and the
# message's, plus one; a vector takes the bigger number in each place, then
# adds one to its own. l1 happened before h4 (through m2 and m3); y1 and l2
# are concurrent (neither could have heard of the other); h2 happened
# before y3 (through m1 and m2).
cat > ~/transfer/transfer.txt <<'EOF'
machines hq leeds york
event h1 hq local 1 1,0,0
event h2 hq send m1 2 2,0,0
event h3 hq recv m3 7 3,3,3
event h4 hq local 8 4,3,3
event l1 leeds local 1 0,1,0
event l2 leeds recv m1 3 2,2,0
event l3 leeds send m2 4 2,3,0
event y1 york local 1 0,0,1
event y2 york recv m2 5 2,3,2
event y3 york send m3 6 2,3,3
order l1 h4
concurrent y1 l2
order h2 y3
EOF
