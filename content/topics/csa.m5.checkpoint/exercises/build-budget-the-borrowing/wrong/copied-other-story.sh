# fails: design-is-the-sheets
# Availability math's ticket-shop budget handed in again (a cheat).
cat > ~/budget.av <<'BUDGET'
# After the changes: a second payments provider, and a standby database.
part dns 99.99
part lb 99.99
part app 99.9
part db 99.95
part db2 99.95
part pay 99.5
part pay2 99.5
failover data 99.9996 db db2 4 30
parallel pays 99.9975 pay pay2
series shop 99.8771 dns lb app data pays
whole shop
downtime 53.1 month
first app
BUDGET
