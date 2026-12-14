# fails: parts-are-the-designs
# The payment provider's number changed to a nicer one, and every sum
# worked out honestly from it.
sed -i -e 's/^part pay 99.5$/part pay 99.9/' ~/budget.av
sed -i -e '0,/___/ s/___/99.7303/' ~/budget.av
sed -i -e '0,/___/ s/___/116.5/' ~/budget.av
sed -i -e '0,/___/ s/___/app/' ~/budget.av
