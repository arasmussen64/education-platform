# fails: poison-set-aside
# One delivery only: given up at once, so a passing failure is never tried again.
sed -i -e 's/--max-msgs ___/--max-msgs 50/' -e 's/--discard ___/--discard new/' \
  -e "s/--subjects '___'/--subjects '\$JS.EVENT.ADVISORY.CONSUMER.MAX_DELIVERIES.EMAILS.*'/" \
  -e 's/--max-deliver ___/--max-deliver 1/' ~/mq/emails.sh
bash ~/mq/emails.sh
