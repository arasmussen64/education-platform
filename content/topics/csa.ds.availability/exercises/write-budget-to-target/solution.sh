# The drill: the longest run of failed requests in a row is 11.9 seconds
# (the first failure at 4.802 s, the last at 16.600 s, plus the tenth of a
# second each request stands for). Round it up: 12 seconds a switch.
awk '$2 != 200' ~/drill/probe.log | head -n 1; awk '$2 != 200' ~/drill/probe.log | tail -n 1
# As it is, the shop is about 99.38%: the payment provider alone costs
# 0.5 of the 0.62 points, so pay2 comes first (99.88%, 150), and that is
# still short of 99.9%. With 250 left, app2 (200) makes the app server a
# pair: 99.9772% for 350. lb-premium costs 400 by itself.
# The database pair switches, so it is a failover line: 4 switches a year
# of 12 s. The app servers and the payment providers stand in for each
# other at once, so they are parallel lines. "cat > FILE <<'BUDGET'" writes
# every line up to BUDGET into the file. With the payment providers and
# the app servers doubled, the DNS and the balancer (a tie) now cost the
# shop the most: either is the part to replace first.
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
failover data 99.9998 db db2 4 12
parallel pays 99.9975 pay pay2
series shop 99.9772 dns lb apps data pays
whole shop
downtime 9.8 month
first dns
BUDGET
av-check sums ~/budget.av
av-check first ~/budget.av
