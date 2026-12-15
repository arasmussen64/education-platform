# fails: design-is-the-sheets
# The switch's seconds guessed from the settings' best case, not read
# off the drill.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb 99.95
part api 99.97
part db 99.9
part lic 99.5
part db2 99.9
part lic2 99.5
failover loans 99.99981 db db2 6 4.5
parallel licence 99.9975 lic lic2
series borrow 99.90734 dns lb api loans licence
whole borrow
downtime 487.0 year
first lb
BUDGET
