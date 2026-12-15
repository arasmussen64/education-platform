# Pagewell holds: the platform team's design, for review

When every copy of a title is out on loan, a member can place a **hold**. When a copy comes back, the next member in line gets a notice on their phone and has 48 hours to borrow it. This is the platform team's design for the holds service. It runs in the same three zones as the rest of Pagewell; each zone is up 99.97% of the time, and the zones fail independently of each other. The design states facts and never calls anything weak.

**E1. Placing a hold from the app.** If placing a hold fails, the app tries again, up to 3 tries in all, waiting a random time between 0 and 2 seconds before each new try. The API behind it never retries a hold itself, and each hold carries a key the member's phone made, so a second try of the same hold is recognised and not counted twice.

**E2. The holds API.** The API servers run in all three zones, the same number in each, and each zone has enough servers to carry the busiest hour with any one zone lost. Each server's liveness check asks only whether its own process answers.

**E3. The holds table.** Holds are kept in a key-value store spread over 16 partitions. A hold's key is the title's id, hashed to choose the partition, so a title's whole waiting line sits together and is read in one request. The store's documentation says one partition takes at most 1,000 writes a second. On the day a bestseller comes out, the libraries expect 5,000 holds a second for the first hour, 4,000 of them for that one title.

**E4. Members' notices.** Each member's list of notices is kept in the same store, keyed by the member's id, hashed over the 16 partitions. 600,000 members have at least one notice, and no member has more than 30.

**E5. Sending a notice.** A notice worker calls the push gateway, and the gateway calls the phone platform's push service. The worker gives each notice 4 tries. The gateway gives each call it makes 3 tries, and the client library the gateway uses tries each call 3 times as well, by default. Every call times out after 2 seconds, and no try waits before the next one.

**E6. Signing in.** Every API server checks each request against the member's session, which is kept in one Valkey server in zone `a`, with no copy anywhere else. If that server is lost, every request fails until a new one is built and members have signed in again. Counting its zone's outages as well as its own, the Valkey server is up 99.7% of the time.

**E7. Who is next.** When a copy comes back, one notice worker decides who is next, while it holds a lock from a lock service. The lock service has four members, two in zone `a` and two in zone `b`, and grants a lock only with a majority of its members agreeing. A member is up whenever its zone is.

**E8. The notice queue.** Notices wait in a queue that keeps 3 copies of every message, one in each zone. A worker acknowledges a message only after the notice has been sent, and each notice carries an idempotency key, which the push gateway checks, so a message delivered twice sends one notice.

**E9. The API and the loans database.** The API waits at most 300 ms for the loans database, whose 99th percentile answer takes 40 ms. A request that waits longer gets an error the app shows as "try again".

**E10. Copies available.** The catalogue page shows how many copies of a title are free from an asynchronous copy of the loans database in another zone, which can be a few seconds behind. Borrowing itself always asks the loans database's primary.

**E11. Readiness.** Each API server's readiness check asks only whether that server has finished starting and loaded its settings; it never asks the holds table, the sessions or anything else the servers share. The balancer takes a server out after 3 failed checks in a row.

**E12. Unclaimed holds.** A job passes a hold to the next member after 48 hours unclaimed. It runs every minute on the notice workers, with the lock from E7 so only one runs at a time, and every write it makes carries the lock's fencing token, which the holds table checks.
