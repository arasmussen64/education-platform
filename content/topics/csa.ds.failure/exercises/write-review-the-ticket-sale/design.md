# Encore: the ticket sale, before it is built

Encore sells tickets for big concerts. A sale opens at a set minute and the
fans all arrive at once. This is the design of the buying path as the team
sent it for review: the fans' app, an API gateway, the ticket service, the
payment service and the seat database. Each element is numbered; three are
marked (sum), and each of those gives the figures for a number your review
must work out. Every setting the design relies on is stated in it.

E1. (sum, as a multiple: x) A seat lookup that fails is retried at every
layer. The app tries a request up to 3 times, the gateway passes each one
to the ticket service up to 2 times, and the ticket service asks the seat
database up to 4 times. If the database stops answering, how many queries
can one tap on Buy become, at most?

E2. (sum, in retries) When a request fails, every app waits exactly 1
second and tries again, then exactly 2 seconds. At 10:00:00, 200,000 fans
press Buy at once, and 40% of those first tries fail. How many retries
arrive in the second from 10:00:01?

E3. The seat database stops any statement after 2 seconds. The ticket
service waits up to 5 seconds for the database. The gateway waits up to 3
seconds for the ticket service.

E4. When the gateway hears nothing back from the payment service within its
time, it sends the same POST /pay again. A payment carries no key of its
own: the payment service sees each POST as a new payment.

E5. (sum, in s) Buy requests the ticket service can't start at once wait in
a queue with no limit. The service finishes 250 requests a second. On the
sale morning the queue holds 6,000 requests. How long does the last one in
the queue wait before it starts?

E6. Each ticket-service instance's readiness check asks the shared seat
database for a row. An instance that fails it gets no traffic until it
passes again.

E7. The "My tickets" page asks the profile service for the fan's photo with
a timeout of 300 ms. If no photo comes back in time, the page is shown
without it.

E8. The gateway retries a failed seat lookup once, and its retries may be
at most 10% of the lookups it passes on, counted over the last 10 seconds.
Beyond that it returns the failure at once.

E9. The venue map tile comes from a map service in the same data centre,
"so it is always fast": the ticket service calls it with no timeout.

E10. Each instance's liveness check is /livez, answered by the process
itself, without asking anything else.

E11. A purchase holds the seat, takes the payment and issues the ticket in
three services, each with its own database. The ticket service commits all
three together with two-phase commit: each database prepares and holds its
locks until the ticket service says commit.

E12. A refund runs as steps: release the seat, return the payment, cancel
the ticket. If a step fails, the steps already done are undone, and every
step and undo carries the order's id, so a step sent twice is done once.
