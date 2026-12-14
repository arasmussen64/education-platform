# Citybike: the design, before it is built

Citybike is a city's bike-hire scheme: 60 stations of 40 docks each, an
app for riders, and a central API in one cloud region with its database
beside it. A mobile operator's network joins every dock to the API. This
is the design as the scheme's team sent it for review. Each element is
numbered; three are marked (sum), and each of those gives the figures for
a number your review must work out.

E1. When a rider returns a bike, the dock asks the central API to confirm
the return, and waits for the answer before it locks the bike. The dock
sets no time limit on the wait: "the API always answers."

E2. The API's address, 203.0.113.40, is built into each dock's firmware.
Changing it means visiting every dock with a laptop.

E3. (sum, in seconds) A station's page in the app asks the API for the
station, then for each of its 40 docks in turn: 41 calls, one after
another, on one open connection. From the riders' phones the API is
60 ms away, there and back. "It was instant in the test lab." How long
does the page wait for its calls?

E4. The payment call has a 3-second limit. Past it the app says "payment
not confirmed, try again", and no hire starts.

E5. (sum, in minutes) At 03:00 each of a station's 40 docks uploads the
day's log, 30 MB, over the station's one mobile link, which sends 2 Mbit/s.
"Nights are quiet, so the logs will be in before the docks open to riders
at 04:00." How long does the station's link take to carry one night's
logs?

E6. Docks and the API talk plain HTTP, "because the mobile operator's
network is private".

E7. The API finds its database by name, and the name's record has a
30-second TTL. Moving the database to a new server is "change the record".

E8. Every dock's traffic crosses the mobile operator's network, which the
operator runs. The scheme's failure plan lists failures of the scheme's
own machines only, and says that every firewall and routing change goes
through the scheme's change board.

E9. (sum, in MB) Each dock sends a 200-byte "alive" message every second
over the mobile link, which the operator bills by the byte. Each message
goes in a new secure connection, which costs about 6,000 bytes to set up.
The budget's line for data is 0. How many megabytes (1 MB is 1,000,000
bytes) does one dock send in a day?

E10. Between the cloud region and the depot's servers, traffic goes
through an IPsec tunnel, and each service still checks a token on every
request.

E11. A partner's journey planner will call the API to show free bikes.
"Their requests will look exactly like ours, since everyone uses JSON":
the API has no version field, and nothing checks what arrives.

E12. The nightly rebalancing job, which sends vans to move bikes between
stations, reads its list of stations from a file made when the scheme was
installed. New stations are added to the database.

E13. A dock sends "bike returned" to the API once. If no answer comes, it
throws the message away: "the network delivers what is sent."

E14. The app's home screen has a budget: 2 calls of 60 ms each, inside a
300 ms target, and the team measures it in production every day.
