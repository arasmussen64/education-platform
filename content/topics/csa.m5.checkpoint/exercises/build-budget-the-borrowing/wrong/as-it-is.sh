# fails: meets-target-within-money
# The design as it is, nothing bought: below the promise.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb 99.95
part api 99.97
part db 99.9
part lic 99.5
series borrow 99.31106 dns lb api db lic
whole borrow
downtime 3621.1 year
first lic
BUDGET
