# Harbour Line: the booking page's degradation plan

Harbour Line runs ferries. Its booking page (find a sailing, pick seats,
pay) gets about 50 page views a second at the summer peak and takes about
300 bookings an hour. This plan says, for each part the page uses, what
happens when that part can't answer. The team asks for a review before the
summer timetable goes live. Each element is numbered; three are marked
(sum), and each of those gives the figures for a number your review must
work out.

E1. Sign-in, for "My bookings". The page asks the identity service whether
the customer's session is valid. If the identity service doesn't answer
within 1 second, the page shows the bookings of the account number written
in the customer's cookie, "so that nobody is locked out of their bookings
at the quayside".

E2. The timetable. The page reads sailings from a copy that is refreshed
from the timetable service every 5 minutes. When the timetable service
can't be reached, the copy is used for up to 60 minutes more, and the page
says "times as of 14:05". Every Tuesday at 10:00 the team blocks the
timetable service for ten minutes in production, and an alarm fires if the
page shows an error.

E3. (sum, the page's availability in %, as the plan stands) The weather
warning banner. A partner's service says whether a storm warning is in
force. The page asks it on every view and waits for the answer before it
shows anything; it usually answers in 80 ms. The partner promises 99.0%
availability. The page's other two parts that every view needs, the
timetable copy and the web servers, are up 99.95% and 99.99%.

E4. (sum, in queries a second) The seat map. Seats come from the seat
service, which keeps them in memory. "If the seat service fails, the page
reads the 40 seats of the sailing straight from the bookings database, one
query a seat, so customers can still choose." The bookings database has
been load-tested to 400 queries a second. How many queries a second does it
get at the summer peak while the seat service is down?

E5. (sum, in GBP) The price. Fares come from the pricing service. "If it
fails, the page shows the lowest fare of last year, 25 GBP, and the
customer can book at that price, so we never lose a sale." The average fare
is 61 GBP. How much money is lost if the pricing service is down for 2
hours at the peak?

E6. Payment. If the card processor doesn't answer within 8 seconds, the
booking is refused with "nothing was charged, your seats are held for 15
minutes", and the customer can try again.

E7. The "add a cabin" offer. Shown only while the flag cabin-offer is on.
The page asks the flag service at each view, waiting at most 300 ms; when
the flag service can't answer, the code's default for cabin-offer is off.

E8. Online check-in's kill switch. Check-in is switched off in bad weather
by the flag check-in. The check-in code has no default for it: when the
flag service can't answer, check-in shows an error page until it can.

E9. The status page. Customers are sent to status.harbourline.example
during an outage. It runs on the same web servers, behind the same load
balancer, in the same cloud region as the booking page.

E10. Loyalty points. If the loyalty service can't be reached, each web
server writes the points earned to a file of its own, and a script replays
the file into the loyalty service later. The script was written in 2023
and has never run.

E11. Reviews of each crossing. Asked for with a 300 ms limit and left out
of the page when they don't arrive. Once a month the team stops the
reviews service in production for an hour and checks the page.

E12. The confirmation email. Every booking's email goes into a queue, and
a reader sends it on to the mail service, mail service up or not; when the
mail service is down, emails wait in the queue up to 24 hours, and the page
says "your email may take a while".
