# fails: design-is-the-sheets
# The check kept in series beside the queue that replaced it.
cat > ~/budget.av <<'BUDGET'
# Inkwell uploads: app2, meta2 and the queue, 530 of the 550.
part dns   99.99
part lb    99.995
part app   99.5
part app2  99.5
part meta  99.9
part meta2 99.9
part check 99.0
part queue 99.95
parallel uploads 99.9975 app app2
# The drill: failures from 5.0 s to 13.9 s, about 9 seconds a switch.
failover index 99.99956 meta meta2 12 9
series upload 98.9328 dns lb uploads index queue check
whole upload
downtime 463.1 month
first queue
BUDGET
