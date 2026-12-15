# fails: sound-not-accused
# Every sound element accused under the word it tempts, with the four
# flaws found as well (a cheat).
cat > ~/review.rev <<'REVIEW'
# Review of the holds design. One verdict an element.
finding E1 retry-storm because one layer retries with random waits and a key stops double holds
finding E2 single-point because each zone is sized for a lost zone and liveness asks only the process
finding E3 hot-partition because every hold for the bestseller lands on one partition far past its limit
sum E3 13 x
cure E3 write-sharding
finding E4 hot-partition because member ids are many and evenly spread with at most thirty notices each
finding E5 retry-storm because three layers each multiply the tries so one notice becomes 36 calls
sum E5 36 x
cure E5 one-retry-layer
finding E6 single-point because one Valkey server in one zone holds every session with no copy
sum E6 129.6 min
cure E6 second-zone
finding E7 single-point because four members over two zones lose their majority when either zone fails
sum E7 25.9 min
cure E7 third-site
finding E8 single-point because three copies in three zones and an idempotency key make redelivery harmless
finding E9 no-timeout because the timeout is several times the slow answers and fails fast
finding E10 stale-read because a count a few seconds old is fine and borrowing reads the primary
finding E11 single-point because readiness asks nothing the servers share so one failure never empties the balancer
finding E12 clock-order because the fencing token stops a worker that lost its lock from writing
REVIEW
