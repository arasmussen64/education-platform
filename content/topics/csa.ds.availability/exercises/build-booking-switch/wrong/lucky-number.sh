# fails: budget-switch-is-real
# The balancer left as it was, and a budget that says a switch takes 1 second.
cat > ~/budget.av <<'BUDGET'
part lb 99.99
part app1 99.9
part app2 99.9
part db 99.99
failover pair 99.9987 app1 app2 365 1
series booking 99.9787 lb pair db
whole booking
downtime 111.7 year
first lb
BUDGET
