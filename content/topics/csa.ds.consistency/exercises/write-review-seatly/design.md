# Seatly: booking for a cinema chain (design for review)

One database, written in Frankfurt (the primary). Copies in São Paulo and Singapore follow it
without being waited for, and are usually under a second behind. Each numbered element is one
decision. Three are marked (sum).

- **E1. Seat map while browsing.** Read from the nearest copy. It may be a second old. A seat is checked again when it is bought.
- **E2. Buying a seat (sum).** The app reads the seat from the nearest copy and, if it is free there, writes "sold" to the primary. At the peak 40 purchases a second arrive for one film, and the copies are 250 ms behind. (sum: how many purchases are decided inside one 250 ms gap, in purchases)
- **E3. Changing an email address.** The app writes the new address to the primary, then reloads the profile page from the nearest copy.
- **E4. Booking history.** Served by three copies in one region behind a balancer that sends each request to the next copy in turn.
- **E5. Film comments.** Comments are read from the nearest copy. Replies to them are read from the primary, "so that replies are always fresh".
- **E6. Trailer view counter (sum).** A view is counted only when all three cities have it. A write in Frankfurt alone takes 4 ms; the round trip from Frankfurt is 200 ms to São Paulo and 160 ms to Singapore. (sum: how long counting one view takes, in ms)
- **E7. Network faults.** "The database is CA: consistent and available. We do not expect the cities to lose touch, so the design defines no behaviour for it."
- **E8. Gift-card balance.** Every spend reads the balance from the primary and is refused if the primary cannot be reached.
- **E9. "Now showing" list (sum).** The list changes once a week. The app reads it 3,000 times a second, each read 2 KB, and asks for a strongly consistent read every time "to be safe". The database charges one read unit for a strongly consistent read of up to 4 KB and half a unit for an eventually consistent one. (sum: read units a second the design pays for, in units)
- **E10. A member's own bookings.** The app keeps the token the database returned with the member's last write and sends it with each read. A copy that has not reached that token passes the read to one that has.
