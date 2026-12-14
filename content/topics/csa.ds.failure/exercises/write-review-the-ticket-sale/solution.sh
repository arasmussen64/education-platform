# The review, written into ~/review.rev in one go. "cat > FILE <<'END'"
# writes the lines up to END into FILE. In the lab you would type it in
# nano, element by element, running "design-check reads" as you go.
cat > ~/review.rev <<'END'
# Encore's ticket sale, reviewed for how it handles failure.
finding E1 amplified-retries because every layer retries so the tries multiply down the chain
sum E1 24 x
cure E1 one-retry-layer
finding E2 no-jitter because every app waits exactly one second so the retries arrive together
sum E2 80000 retries
cure E2 full-jitter
finding E3 timeout-order because the ticket service keeps waiting after the gateway has given up
cure E3 nest-timeouts
finding E4 unsafe-retry because a payment sent again with no key can be taken twice
cure E4 idempotency-key
finding E5 unbounded-queue because requests wait far longer than any fan will stay
sum E5 24 s
cure E5 admission-control
finding E6 deep-check because one slow shared database takes every instance out at once
cure E6 shallow-readiness
sound E7 because a short timeout and a page without the photo keep the page working
sound E8 because one retry capped at a tenth of lookups cannot become a storm
finding E9 no-timeout because a map that hangs holds every thread that calls it
cure E9 add-timeout
sound E10 because the process answers by itself so a slow database restarts nothing
finding E11 blocking-commit because prepared databases hold their locks while they wait for the coordinator
cure E11 saga
sound E12 because each step can be undone and a repeated step is done once
END
design-check reads ~/review.rev
design-check complete ~/review.rev
