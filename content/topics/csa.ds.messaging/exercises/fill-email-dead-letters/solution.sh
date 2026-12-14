# The four gaps, filled (in the lab you'd use nano ~/mq/emails.sh):
# at most 50 emails waiting; when that many wait, a new one is refused
# (discard new), never an old one thrown away (discard old); the notices go to
# every MAX_DELIVERIES advisory of the EMAILS stream's consumers; and an
# email is delivered at most 3 times before the broker gives up on it.
sed -i -e 's/--max-msgs ___/--max-msgs 50/' -e 's/--discard ___/--discard new/' \
  -e "s/--subjects '___'/--subjects '\$JS.EVENT.ADVISORY.CONSUMER.MAX_DELIVERIES.EMAILS.*'/" \
  -e 's/--max-deliver ___/--max-deliver 3/' ~/mq/emails.sh
bash ~/mq/emails.sh
