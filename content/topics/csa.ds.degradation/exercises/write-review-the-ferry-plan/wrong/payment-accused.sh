# fails: sound-left-alone
# Payment's refusal accused of failing open: it fails closed, as money must.
# The review, written into ~/review.rev in one go. "cat > FILE <<'END'"
# writes the lines up to END into FILE. In the lab you would type it in
# nano, element by element, running "design-check reads" as you go.
cat > ~/review.rev <<'END'
# Harbour Line's degradation plan, reviewed.
finding E1 fails-open because an access check lets anyone with a cookie see bookings while identity is down
cure E1 fail-closed
sound E2 because a dated copy with its time shown and a weekly drill in production
finding E3 takes-down because an optional banner with no time limit makes every view wait for it
sum E3 98.94 %
cure E3 leave-out
finding E4 heavier because the fallback sends forty queries a view to a database far weaker than the seat service
sum E4 2000 queries
cure E4 failover
finding E5 made-up because a fare is invented and honoured when the real price cannot be known
sum E5 21600 GBP
cure E5 refuse-clearly
finding E6 fails-open because the booking is refused after eight seconds of waiting
cure E6 longer-timeout
sound E7 because an optional offer with a safe default when flags cannot be read
finding E8 no-default because the switch has no value of its own so the flag service becomes a hard dependency
cure E8 code-default
finding E9 same-fate because the status page shares servers balancer and region with what it reports on
cure E9 own-infrastructure
finding E10 untested because the replay script has never run and nothing exercises it
cure E10 drill-it
sound E11 because optional reviews have a short limit and are switched off on purpose every month
sound E12 because the queue is the normal path for every booking whether mail works or not
END
design-check reads ~/review.rev
design-check complete ~/review.rev
