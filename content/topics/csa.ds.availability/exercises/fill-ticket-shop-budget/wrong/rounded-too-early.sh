# fails: sums-right
# The availability rounded to 99.3 before the downtime was worked out.
sed -i -e '0,/___/ s/___/99.3309/' ~/budget.av
sed -i -e '0,/___/ s/___/302.4/' ~/budget.av
sed -i -e '0,/___/ s/___/pay/' ~/budget.av
