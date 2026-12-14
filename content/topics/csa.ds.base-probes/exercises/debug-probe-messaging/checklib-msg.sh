# Helpers for the messaging labs' checks. Source after checklib.sh.
js() { on mq nats "$@"; }
newid() { echo "$1$(head -c 4 /dev/urandom | od -An -tx1 | tr -d ' \n')"; }
# publish SUBJECT ID AMOUNT [MSGID]: as checkout does; prints the broker's answer
publish() { js pub --jetstream "$1" "{\"order\":\"$2\",\"amount\":$3}" -H "Nats-Msg-Id:${4:-$2}" 2>&1 | tail -1; }
charges() { grep -c " $1 " /var/lib/bank/ledger 2>/dev/null || true; }
cursor() { journalctl -n 0 --show-cursor | sed -n 's/^-- cursor: //p'; }
since() { journalctl --after-cursor "$1" -u 'shop-worker@*' -o cat; }
# wait_until TRIES CMD...: tries CMD every half second
wait_until() { local n=$1; shift; for _ in $(seq 1 "$n"); do "$@" && return 0; sleep 0.5; done; return 1; }
stream_json() { js stream info "$1" -j 2> /dev/null; }
consumer_json() { js consumer info "$1" "$2" -j 2> /dev/null; }
