# fails: design-is-the-sheets
# The standby database written as if its switch cost nothing.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb 99.95
part api 99.97
part db 99.9
part lic 99.5
part db2 99.9
part lic2 99.5
parallel loans 99.9999 db db2
parallel licence 99.9975 lic lic2
series borrow 99.90743 dns lb api loans licence
whole borrow
downtime 486.6 year
first lb
BUDGET
