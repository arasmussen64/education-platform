# fails: budget-meets-target
# The balancer left as it was, and an honest budget: 12 seconds a switch, which misses the target.
cat > ~/budget.av <<'BUDGET'
part lb 99.99
part app1 99.9
part app2 99.9
part db 99.99
failover pair 99.9860 app1 app2 365 12
series booking 99.9660 lb pair db
whole booking
downtime 178.6 year
first lb
BUDGET
