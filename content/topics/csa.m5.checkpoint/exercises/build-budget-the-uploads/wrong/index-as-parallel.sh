# fails: design-is-the-sheets
# The standby index written as if its switch cost nothing.
cat > ~/budget.av <<'BUDGET'
# Inkwell uploads: app2, meta2 and the queue, 530 of the 550.
part dns   99.99
part lb    99.995
part app   99.5
part app2  99.5
part meta  99.9
part meta2 99.9
part queue 99.95
parallel uploads 99.9975 app app2
# The drill: failures from 5.0 s to 13.9 s, about 9 seconds a switch.
parallel index 99.9999 meta meta2
series upload 99.9324 dns lb uploads index queue
whole upload
downtime 29.2 month
first queue
BUDGET
