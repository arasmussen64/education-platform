#!/bin/bash
# Sets up the shop's emails on the message broker (mq). Run it with
#   bash ~/mq/emails.sh
# It removes what an earlier run made first, so you can run it again after a
# change. FILL IN: replace each ___ (the lab's prompt says what each is for).
on mq nats stream rm EMAILS -f 2> /dev/null
on mq nats stream rm DEAD-EMAILS -f 2> /dev/null

# The emails waiting to be sent: on disk, each removed once a worker has
# sent it, and a resend with the same message id within 2 minutes stored once.
on mq nats stream add EMAILS --subjects 'emails.>' --storage file --retention work \
  --max-msgs ___ --discard ___ --dupe-window 2m --defaults

# Where the broker's notices about emails it gave up on are kept, on disk.
on mq nats stream add DEAD-EMAILS --subjects '___' --storage file --defaults

# The workers' consumer: an email not acknowledged within 6 s is offered
# again, and the broker gives up on it after this many deliveries in all.
on mq nats consumer add EMAILS send --pull --ack explicit --wait 6s --max-deliver ___ --defaults
