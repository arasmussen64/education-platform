# fails: budget-reads
# Two gaps filled and the part to replace first forgotten.
sed -i -e '0,/___/ s/___/99.3309/' ~/budget.av
sed -i -e '0,/___/ s/___/289.0/' ~/budget.av
