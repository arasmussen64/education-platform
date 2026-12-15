# One budget that meets the promise within the money. cat > FILE
# <<'BUDGET' writes the lines that follow, up to BUDGET, into FILE; in the
# lab you type them with nano ~/budget.av.
# The drill's failures run from 5.000 s to 13.900 s: 9 seconds with nobody
# served. Only app2, meta2 and the queue together meet 99.85% within 550.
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
failover index 99.99956 meta meta2 12 9
series upload 99.9321 dns lb uploads index queue
whole upload
downtime 29.3 month
first queue
BUDGET
av-check sums ~/budget.av
av-check first ~/budget.av
