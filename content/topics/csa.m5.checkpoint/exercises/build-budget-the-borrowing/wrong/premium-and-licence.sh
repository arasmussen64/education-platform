# fails: meets-target-within-money
# The premium balancer and the second licence region: they meet the
# promise and cost 560 of the 500.
cat > ~/budget.av <<'BUDGET'
part dns 99.99
part lb-premium 99.999
part api 99.97
part db 99.9
part lic 99.5
part lic2 99.5
parallel licence 99.9975 lic lic2
series borrow 99.85655 dns lb-premium api db licence
whole borrow
downtime 754.0 year
first db
BUDGET
