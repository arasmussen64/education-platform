# fails: poison-set-aside
# No limit: an unreadable email comes round for ever.
sed -i -e 's/--max-msgs ___/--max-msgs 50/' -e 's/--discard ___/--discard new/' \
  -e "s/--subjects '___'/--subjects '\$JS.EVENT.ADVISORY.CONSUMER.MAX_DELIVERIES.EMAILS.*'/" \
  -e 's/--max-deliver ___/--max-deliver=-1/' ~/mq/emails.sh
bash ~/mq/emails.sh
