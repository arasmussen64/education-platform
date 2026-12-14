# fails: script-filled
# The settings typed straight into the broker; the script still has its gaps.
on mq nats stream add EMAILS --subjects 'emails.>' --storage file --retention work \
  --max-msgs 50 --discard new --dupe-window 2m --defaults
on mq nats stream add DEAD-EMAILS --subjects '$JS.EVENT.ADVISORY.CONSUMER.MAX_DELIVERIES.EMAILS.*' --storage file --defaults
on mq nats consumer add EMAILS send --pull --ack explicit --wait 6s --max-deliver 3 --defaults
