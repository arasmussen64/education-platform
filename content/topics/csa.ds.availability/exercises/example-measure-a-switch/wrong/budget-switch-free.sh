# fails: budget-adds-up
# A budget whose sums are right, with the pair written as parallel: as if
# the switch cost nothing.
mkdir -p ~/example
cat > ~/example/budget.av <<'BUDGET'
part lb 99.99
part app1 99.5
part app2 99.5
part db 99.95
parallel pair 99.9975 app1 app2
series shop 99.9375 lb pair db
whole shop
downtime 27.0 month
first db
BUDGET
