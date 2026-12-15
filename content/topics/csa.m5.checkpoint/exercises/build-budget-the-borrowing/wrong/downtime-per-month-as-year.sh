# fails: sums-right
# A 30-day month's downtime written as a year's.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb 99.95
part api 99.97
part db 99.9
part lic 99.5
part db2 99.9
part lic2 99.5
failover loans 99.99974 db db2 6 8.6
parallel licence 99.9975 lic lic2
series borrow 99.90726 dns lb api loans licence
whole borrow
downtime 40.1 year
first lb
BUDGET
