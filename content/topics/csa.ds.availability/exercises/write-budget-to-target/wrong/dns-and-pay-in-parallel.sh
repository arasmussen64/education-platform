# fails: design-is-the-sheets
# The DNS and the payment provider grouped as stand-ins for each other, which they aren't.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb 99.99
part app 99.9
part app2 99.9
part db 99.95
part db2 99.95
part pay 99.5
parallel apps 99.9999 app app2
failover data 99.9998 db db2 4 12
parallel edge 99.99995 dns pay
series shop 99.9897 lb apps data edge
whole shop
downtime 4.5 month
first lb
BUDGET
