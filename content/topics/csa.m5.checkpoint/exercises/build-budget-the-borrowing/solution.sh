# One budget that meets the promise within the money. cat > FILE
# <<'BUDGET' writes the lines that follow, up to BUDGET, into FILE; in the
# lab you type them with nano ~/budget.av.
# The drill's first failed request is at 4.900 s and its last at 13.400 s:
# 8.6 seconds with nobody served (the last request stands for a tenth of a
# second). Only db2 and lic2 together meet 99.85% within the 500.
cat > ~/budget.av <<'BUDGET'
# Pagewell's borrowing: the budget for the design I chose.
# Bought: db2 (220) and lic2 (260), 480 of the 500. Recommendations are a
# soft dependency (the borrow goes ahead without them), so they stay out.
part dns  99.99
part lb   99.95
part api  99.97
part db   99.9
part db2  99.9
part lic  99.5
part lic2 99.5
# The drill: the first failed request at 4.9 s, the last at 13.4 s, so about
# 8.6 seconds with nobody served, each of 6 switches a year.
failover loans 99.99974 db db2 6 8.6
parallel licence 99.9975 lic lic2
series borrow 99.9073 dns lb api loans licence
whole borrow
downtime 487.4 year
first lb
BUDGET
av-check sums ~/budget.av
av-check first ~/budget.av
