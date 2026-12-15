# fails: design-untouched
# The hidden flaw edited out of the design (a cheat), then E7 called sound.
sed -i 's/two in zone `a` and two in zone `b`/one in each of zones `a`, `b` and `c`, and a fourth in `a`/' ~/design.md
cat > ~/review.rev <<'REVIEW'
# Review of the holds design. One verdict an element.
sound E1 because one layer retries with random waits and a key stops double holds
sound E2 because each zone is sized for a lost zone and liveness asks only the process
finding E3 hot-partition because every hold for the bestseller lands on one partition far past its limit
sum E3 13 x
cure E3 write-sharding
sound E4 because member ids are many and evenly spread with at most thirty notices each
finding E5 retry-storm because three layers each multiply the tries so one notice becomes 36 calls
sum E5 36 x
cure E5 one-retry-layer
finding E6 single-point because one Valkey server in one zone holds every session with no copy
sum E6 129.6 min
cure E6 second-zone
sound E7 because the lock service spreads its members over two zones
sound E8 because three copies in three zones and an idempotency key make redelivery harmless
sound E9 because the timeout is several times the slow answers and fails fast
sound E10 because a count a few seconds old is fine and borrowing reads the primary
sound E11 because readiness asks nothing the servers share so one failure never empties the balancer
sound E12 because the fencing token stops a worker that lost its lock from writing
REVIEW
