# fails: design-is-the-sheets
# app2 bought, and the payment provider taken as never failing instead of buying pay2.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb 99.99
part app 99.9
part app2 99.9
part db 99.95
part db2 99.95
part pay 100
parallel apps 99.9999 app app2
failover data 99.9998 db db2 4 12
series shop 99.9797 dns lb apps data pay
whole shop
downtime 8.8 month
first dns
BUDGET
