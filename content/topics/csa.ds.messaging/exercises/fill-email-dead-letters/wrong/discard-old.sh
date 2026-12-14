# fails: full-refuses
# When the stream is full, the oldest waiting email is thrown away.
sed -i -e 's/--max-msgs ___/--max-msgs 50/' -e 's/--discard ___/--discard old/' \
  -e "s/--subjects '___'/--subjects '\$JS.EVENT.ADVISORY.CONSUMER.MAX_DELIVERIES.EMAILS.*'/" \
  -e 's/--max-deliver ___/--max-deliver 3/' ~/mq/emails.sh
bash ~/mq/emails.sh
