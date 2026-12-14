# fails: replace-first-right
# Everything right but the part to replace first: the database, the part everyone worries about.
sed -i -e '0,/___/ s/___/99.3309/' ~/budget.av
sed -i -e '0,/___/ s/___/289.0/' ~/budget.av
sed -i -e '0,/___/ s/___/db/' ~/budget.av
