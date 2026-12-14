# The three gaps. The shop needs all five parts, so they are in series:
# multiply. 0.9999 x 0.9999 x 0.999 x 0.9995 x 0.995 = 99.3309%. (On a
# napkin, add the gaps: 0.01 + 0.01 + 0.1 + 0.05 + 0.5 = 0.67, so about
# 99.33%.) The downtime in a 30-day month (43,200 minutes) is
# (1 - 0.993309) x 43,200 = 289.0 minutes. The payment provider's gap, 0.5
# of the 0.67, is by far the biggest share, so it goes first.
# sed's "0," on the first command changes only the first ___ in the file;
# each later command then finds the next one.
sed -i -e '0,/___/ s/___/99.3309/' ~/budget.av
sed -i -e '0,/___/ s/___/289.0/' ~/budget.av
sed -i -e '0,/___/ s/___/pay/' ~/budget.av
av-check reads ~/budget.av
av-check sums ~/budget.av
av-check first ~/budget.av
