# fails: design-is-the-sheets
# The licence regions given the database's switch, though the API asks
# both at once.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb 99.95
part api 99.97
part db 99.9
part lic 99.5
part db2 99.9
part lic2 99.5
failover loans 99.99974 db db2 6 8.6
failover licence 99.99734 lic lic2 6 8.6
series borrow 99.9071 dns lb api loans licence
whole borrow
downtime 488.3 year
first lb
BUDGET
