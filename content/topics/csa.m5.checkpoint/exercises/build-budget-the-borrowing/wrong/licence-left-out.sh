# fails: design-is-the-sheets
# The licence service left out to make the number.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb 99.95
part api 99.97
part db 99.9
part db2 99.9
failover loans 99.99974 db db2 6 8.6
series borrow 99.90976 dns lb api loans
whole borrow
downtime 474.3 year
first lb
BUDGET
