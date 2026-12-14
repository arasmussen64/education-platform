# fails: poison-set-aside
# The notices' subject names the wrong stream, so nothing is kept.
sed -i -e 's/--max-msgs ___/--max-msgs 50/' -e 's/--discard ___/--discard new/' \
  -e "s/--subjects '___'/--subjects '\$JS.EVENT.ADVISORY.CONSUMER.MAX_DELIVERIES.DEAD-EMAILS.*'/" \
  -e 's/--max-deliver ___/--max-deliver 3/' ~/mq/emails.sh
bash ~/mq/emails.sh
