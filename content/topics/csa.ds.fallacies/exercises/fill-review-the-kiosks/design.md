# Snapshot kiosks: the design, before it is built

Snapshot puts photo-printing kiosks in shops. A customer picks photos on a
kiosk's screen, pays, and the kiosk prints them while they wait. The
kiosks talk to Snapshot's order service in one cloud region, over each
shop's own broadband. This is the design as Snapshot's team wrote it.
Each element is numbered; two are marked (sum) and give the figures for a
number the review works out.

E1. (sum, in seconds) Before printing, the kiosk uploads the customer's
order, about 20 MB of photos, to the order service while the customer
waits. A shop's broadband sends 10 Mbit/s. "The upload is instant in our
office." How long does the customer wait for the upload?

E2. The kiosk finds the order service by name, orders.snapshot.test, and
the name's record has a 60-second TTL.

E3. The kiosk sends the customer's email address and card token to the
order service in plain HTTP, "because the shop's broadband is ours".

E4. The kiosk waits at most 10 seconds for the order service's answer.
Past that, it prints a ticket with a code, and the customer collects the
prints from the shop's counter later.

E5. (sum, in seconds) Before it shows the price page, the kiosk asks the
order service for the price of each of 12 print sizes, one call after
another on one open connection. From a shop, the order service is 90 ms
away, there and back.

E6. A print lab, another company, sends notices when large prints are
ready. "Their notices will give dates the way ours do": nothing checks
the dates that arrive.

E7. Every shop's broadband router is run by that shop's internet provider.
Snapshot's support plan lists failures of Snapshot's own machines only.

E8. Each kiosk sends a 200-byte status message every 5 seconds over a 4G
backup link that is billed by the byte, each in a new secure connection
that costs about 5,000 bytes to set up. The budget for the backup link is
$0.
