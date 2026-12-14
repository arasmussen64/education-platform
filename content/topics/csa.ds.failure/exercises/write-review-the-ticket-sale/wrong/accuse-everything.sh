# fails: sound-left-alone
# A careful-looking review that also accuses E8's budgeted retry and E10's liveness check.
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
finding E8 amplified-retries because the gateway retries the lookups as well as the app
cure E8 one-retry-layer
finding E9 no-timeout because a map that hangs holds every thread that calls it
cure E9 add-timeout
finding E10 deep-check because a liveness check can restart every instance at once
cure E10 shallow-readiness
finding E11 blocking-commit because prepared databases hold their locks while they wait for the coordinator
cure E11 saga
sound E12 because each step can be undone and a repeated step is done once
END
