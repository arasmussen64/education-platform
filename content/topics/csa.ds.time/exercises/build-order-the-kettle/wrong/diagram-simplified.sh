# fails: same
# A simpler diagram of one's own, stamped rightly for itself: every later
# check judges only the lab's diagram.
cat > ~/sale/kettle.txt <<'EOF'
machines ams nyc sgp
event a1 ams local 1 1,0,0
event n1 nyc local 1 0,1,0
event s2 sgp local 1 0,0,1
event n5 nyc local 2 0,2,0
concurrent a1 n1
concurrent a1 s2
concurrent a1 n5
concurrent n1 s2
order n1 n5
concurrent s2 n5
wall-winner s2
causal-last n5
EOF
