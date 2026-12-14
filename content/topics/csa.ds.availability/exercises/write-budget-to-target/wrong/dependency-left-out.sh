# fails: design-is-the-sheets
# The right purchases, and the DNS left out of the sum.
cat > ~/budget.av <<'BUDGET'
part lb 99.99
part app 99.9
part app2 99.9
part db 99.95
part db2 99.95
part pay 99.5
part pay2 99.5
parallel apps 99.9999 app app2
failover data 99.9998 db db2 4 12
parallel pays 99.9975 pay pay2
series shop 99.9872 lb apps data pays
whole shop
downtime 5.5 month
first lb
BUDGET
