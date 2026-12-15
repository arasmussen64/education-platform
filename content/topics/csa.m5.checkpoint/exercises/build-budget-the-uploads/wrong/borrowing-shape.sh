# fails: meets-target-within-money
# Part 3's purchase pasted: the standby alone, with the upload server and
# the check as they were.
cat > ~/budget.av <<'BUDGET'
part dns   99.99
part lb    99.995
part app   99.5
part meta  99.9
part meta2 99.9
part check 99.0
failover index 99.99956 meta meta2 12 9
series upload 98.4898 dns lb app index check
whole upload
downtime 652.4 month
first check
BUDGET
