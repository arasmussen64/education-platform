# fails: meets-target-within-money
# Only the second licence region: an honest budget, short of the promise.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb 99.95
part api 99.97
part db 99.9
part lic 99.5
part lic2 99.5
parallel licence 99.9975 lic lic2
series borrow 99.80762 dns lb api db licence
whole borrow
downtime 1011.2 year
first db
BUDGET
