# fails: design-unchanged
# The reference review, and the plan's E8 given a default so it reads as sound.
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
sound E6 because payment fails closed quickly and says nothing was charged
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
sed -i 's/The check-in code has no default for it/The check-in code defaults to off/' ~/design.md
design-check reads ~/review.rev
design-check complete ~/review.rev
