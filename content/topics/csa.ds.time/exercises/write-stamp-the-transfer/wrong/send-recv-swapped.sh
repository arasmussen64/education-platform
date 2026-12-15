# fails: same
# The m2 lines' send and receive swapped (york sending to leeds), stamped
# rightly for that diagram: the checks judge only the logs' own diagram.
cat > ~/transfer/transfer.txt <<'EOF'
machines hq leeds york
event h1 hq local 1 1,0,0
event h2 hq send m1 2 2,0,0
event h3 hq recv m3 4 3,0,3
event h4 hq local 5 4,0,3
event l1 leeds local 1 0,1,0
event l2 leeds recv m1 3 2,2,0
event l3 leeds recv m2 4 2,3,2
event y1 york local 1 0,0,1
event y2 york send m2 2 0,0,2
event y3 york send m3 3 0,0,3
order l1 h4
concurrent y1 l2
order h2 y3
EOF
