# Ticketline: the data design, before it is built

Ticketline sells tickets for concerts, plays and matches, and scans them
at the venues' doors. Its data is spread over many partitions, each on its
own node. This is the data design as the team sent it for review. Each
element is numbered; three are marked (sum), and each of those gives the
figures for a number your review must work out. Every limit the design
relies on is stated in it.

E1. (sum, as a multiple: x) Orders are partitioned by event: every order
for one event goes to that event's partition. One partition takes at most
1,000 writes a second. When the biggest tour goes on sale, 9,000 orders a
second arrive for that one event, each one write. How many times one
partition's write limit is that?

E2. Door scans are partitioned by range of scan time over 12 nodes: each
node holds one stretch of time, and the newest stretch is on the last node.
"Time passes evenly, so the scans will spread evenly."

E3. Customer profiles are keyed by a random user id, one of 4 million, and
the profile page always asks for one profile by that id.

E4. (sum, in %) Sessions are kept on cache nodes: a session goes to node
number hash(session id) mod 8. On the sale morning 2 nodes will be added,
making 10, and the rule becomes mod 10. "About a fifth of the sessions will
move." What share of sessions will be looked for on a different node?

E5. Tickets are partitioned by their status. A ticket's status is one of
four values: available, held, sold or refunded. "Each status gets its own
partition, so we can add nodes as we grow."

E6. The "My tickets" page asks for all of one customer's tickets. Tickets
are partitioned by event, over 48 partitions, and a customer's tickets may
be for any event.

E7. Seat maps are keyed by venue. There are 4,000 venues, each map is
30 KB, and each venue's map is read about as often as any other's.

E8. (sum, in GB) The audit trail is partitioned by organiser and kept for
12 months. The biggest organiser writes 3 GB of audit records a month. One
partition key's data may hold at most 20 GB. How much will the biggest
organiser's partition need to hold?

E9. Every order is also stored a second time, keyed by a hash of its order
id, and the receipts page looks an order up by that id. There are millions
of orders, and each is read about as often as the next.

E10. A counter, tickets_sold_today, is one key in the store, and every sale
in the country adds one to it.

E11. The ticket cache places keys on a hash ring with 150 points for each
node. A tenth node will be added to the nine on the sale morning.

E12. Gate sensors send a reading every second. Readings are keyed by sensor
first, then by time, and each of the 2,000 sensors sends at the same rate.
