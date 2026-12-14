# fails: meets-the-target-within-the-money
# An honest budget with only the second payment provider bought: 99.88%, short of 99.9%.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb 99.99
part app 99.9
part db 99.95
part db2 99.95
part pay 99.5
part pay2 99.5
failover data 99.9998 db db2 4 12
parallel pays 99.9975 pay pay2
series shop 99.8773 dns lb app data pays
whole shop
downtime 53.0 month
first app
BUDGET
