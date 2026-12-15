# Pagewell: borrowing, and what it may promise

The libraries want to promise members that borrowing works **99.85% of the time, measured over a year**. Borrowing is one request from the app, and it needs each of these, every time (the name in brackets is the part's name for your budget):

| Part | What it does | Availability |
| --- | --- | --- |
| DNS (`dns`) | the cloud's name service, finding `lend.pagewell.test` | 99.99% |
| Balancer (`lb`) | the cloud's load balancer in front of the API | 99.95% |
| API (`api`) | the API servers, spread over three zones | 99.97% |
| Loans database (`db`) | one database server, which records every loan | 99.9% |
| Licence service (`lic`) | the publishers' licence service, which issues the key that opens a borrowed file | 99.5% |

The borrow page also shows "readers also borrowed" suggestions from the recommendations service (`recs`, 99.0%). If it doesn't answer within 200 ms, the page leaves the suggestions out and the borrow goes ahead.

The team may spend **up to 500 a month** (made-up money) on these, any or all of them:

| Name for your budget | What it is | Availability | A month |
| --- | --- | --- | --- |
| `db2` | A standby loans database. It copies every loan from `db` and takes over when `db` fails; the switch leaves nobody served for a few seconds. The team switches about 6 times a year (failures and planned patching together). | 99.9% | 220 |
| `lic2` | The licence service's second region, which the libraries can pay to use as well. The API asks both at once and takes the first answer, so either one is enough; the two regions share nothing. | 99.5% | 260 |
| `lb-premium` | A premium balancer, in place of `lb` | 99.999% | 300 |

Last month the team ran a failover drill on a copy of the loans database and its standby, with the switch set up as it will be in production. A probe sent 10 requests a second through the database pair for 30 seconds, and the active server was hung (it kept its connections but stopped answering) 5 seconds in. The probe's log is `~/drill/probe.log`: on each line, the seconds since the probe started, the HTTP status (`000` means no answer came) and the milliseconds the request took.
