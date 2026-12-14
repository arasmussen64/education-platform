# fails: design-is-the-sheets
# The database and its standby written as parallel, as if their switch cost nothing.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb 99.99
part app 99.9
part app2 99.9
part db 99.95
part db2 99.95
part pay 99.5
part pay2 99.5
parallel apps 99.9999 app app2
parallel data 99.99998 db db2
parallel pays 99.9975 pay pay2
series shop 99.9774 dns lb apps data pays
whole shop
downtime 9.8 month
first dns
BUDGET
