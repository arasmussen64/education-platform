# fails: design-is-the-sheets
# The switch's seconds wished down to one (a cheat).
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb 99.95
part api 99.97
part db 99.9
part lic 99.5
part db2 99.9
part lic2 99.5
failover loans 99.99988 db db2 6 1
parallel licence 99.9975 lic lic2
series borrow 99.90741 dns lb api loans licence
whole borrow
downtime 486.7 year
first lb
BUDGET
