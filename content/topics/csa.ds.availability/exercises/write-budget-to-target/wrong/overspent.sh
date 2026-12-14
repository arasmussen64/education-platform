# fails: meets-the-target-within-the-money
# All three bought: well over the target, and 750 a month against 400.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb-premium 99.999
part app 99.9
part app2 99.9
part db 99.95
part db2 99.95
part pay 99.5
part pay2 99.5
parallel apps 99.9999 app app2
failover data 99.9998 db db2 4 12
parallel pays 99.9975 pay pay2
series shop 99.9862 dns lb-premium apps data pays
whole shop
downtime 6.0 month
first dns
BUDGET
