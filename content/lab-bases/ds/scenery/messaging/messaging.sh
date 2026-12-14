# messaging.sh: the check helpers of csa.ds.messaging's labs. A check starts
#   . /usr/local/lib/dslab/dslib.sh; . /usr/local/lib/dslab/messaging.sh
# Every lab of the topic calls its broker machine mq.

# js ARGS...: the nats tool on mq, against mq's own server.
js() { nats_on mq "$@"; }

# pub SUBJECT JSON MSGID: publishes as a producer does, with a message id;
# prints the broker's last line ("Stored in Stream: ORDERS Sequence: 7",
# "... Duplicate: true", or the error).
pub() { js pub --jetstream "$1" "$2" -H "Nats-Msg-Id:$3" 2>&1 | tail -n 1; }

# seq_of LINE: the stream sequence in a pub's answer, or nothing.
seq_of() { sed -n 's/.*Sequence: \([0-9]*\).*/\1/p' <<< "$1"; }

# paid ID: how many lines the bank's ledger has for an order or a refund.
paid() { grep -c " $1 " /var/lib/bank/ledger 2> /dev/null || true; }

# worked CURSOR: the workers' journal lines after CURSOR (cursor is dslib's).
worked() { journalctl --after-cursor "$1" -u 'shop-worker@*' -o cat --no-pager; }

# count_in CURSOR PATTERN: how many of the workers' lines since CURSOR match
# the extended regular expression PATTERN.
count_in() { worked "$1" | grep -cE "$2" || true; }

# stream_json NAME, consumer_json STREAM NAME: the broker's own record.
stream_json() { js stream info "$1" -j 2> /dev/null; }
consumer_json() { js consumer info "$1" "$2" -j 2> /dev/null; }

# broker_up: the broker answers on mq (a check may be the first thing after
# a boot).
broker_up() { js stream ls -n > /dev/null 2>&1; }

