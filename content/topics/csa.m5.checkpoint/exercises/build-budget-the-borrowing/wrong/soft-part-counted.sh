# fails: design-is-the-sheets
# The suggestions, which a borrow goes ahead without, counted as needed.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb 99.95
part api 99.97
part db 99.9
part lic 99.5
part db2 99.9
part lic2 99.5
part recs 99.0
failover loans 99.99974 db db2 6 8.6
parallel licence 99.9975 lic lic2
series borrow 98.90819 dns lb api loans licence recs
whole borrow
downtime 5738.5 year
first recs
BUDGET
