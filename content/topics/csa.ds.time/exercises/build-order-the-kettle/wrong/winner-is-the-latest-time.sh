# fails: winners
# The write with the latest time in the logs named as the one that came
# after all the others: that is last-write-wins' pick, not the causal last.
cat > ~/sale/kettle.txt <<'EOF'
machines ams nyc sgp
event a1 ams local    1  1,0,0
event a2 ams send m1  2  2,0,0
event a3 ams send m2  3  3,0,0
event a4 ams recv m4  5  4,3,0
event a5 ams recv m5  7  5,3,3
event n1 nyc local    1  0,1,0
event n2 nyc recv m1  3  2,2,0
event n3 nyc send m4  4  2,3,0
event n4 nyc recv m6  8  3,4,4
event n5 nyc local    9  3,5,4
event s1 sgp recv m2  4  3,0,1
event s2 sgp local    5  3,0,2
event s3 sgp send m5  6  3,0,3
event s4 sgp send m6  7  3,0,4
concurrent a1 n1
order a1 s2
order a1 n5
concurrent n1 s2
order n1 n5
order s2 n5
wall-winner s2
causal-last s2
EOF
