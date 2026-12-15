# fails: meets-target-within-money
# Everything bought: 780 of the 500.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb-premium 99.999
part api 99.97
part db 99.9
part lic 99.5
part db2 99.9
part lic2 99.5
failover loans 99.99974 db db2 6 8.6
parallel licence 99.9975 lic lic2
series borrow 99.95624 dns lb-premium api loans licence
whole borrow
downtime 230.0 year
first api
BUDGET
